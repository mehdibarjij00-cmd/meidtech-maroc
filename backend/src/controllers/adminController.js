import express from 'express';
import multer from 'multer';
import * as xlsx from 'xlsx';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

export const adminRouter = express.Router();

/**
 * 1. KPIs et Statistiques du Tableau de bord
 */
adminRouter.get('/dashboard/stats', async (req, res) => {
  try {
    const totalMissions = await prisma.mission.count();
    const reports = await prisma.report.findMany();

    const successful = reports.filter(r => r.missionRealisee === 'SUCCESS').length;
    const partial = reports.filter(r => r.missionRealisee === 'PARTIAL').length;
    const failed = reports.filter(r => r.missionRealisee === 'FAILED').length;
    const pending = totalMissions - reports.length;

    // Calcul du total des frais
    const expenseAgg = await prisma.expense.aggregate({
      _sum: { montant: true },
      _count: true
    });

    res.json({
      totalMissions,
      statusBreakdown: {
        success: successful,
        partial,
        failed,
        pending
      },
      totalExpenses: Number(expenseAgg._sum.montant || 0),
      totalExpensesCount: expenseAgg._count
    });
  } catch (error) {
    console.error('Erreur stats admin:', error);
    res.status(500).json({ error: 'Impossible de charger les statistiques.' });
  }
});

/**
 * 2. Récupérer le planning de la semaine avec filtres
 */
adminRouter.get('/planning', async (req, res) => {
  const { startDate, endDate, technicienId } = req.query;

  try {
    const where = {};
    if (startDate && endDate) {
      where.dateIntervention = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }
    if (technicienId) {
      where.technicienId = technicienId;
    }

    const missions = await prisma.mission.findMany({
      where,
      include: {
        technicien: { select: { id: true, nom: true, email: true } },
        hospital: true,
        rapport: true,
        expenses: true
      },
      orderBy: { dateIntervention: 'asc' }
    });

    res.json(missions);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération du planning.' });
  }
});

/**
 * 3. Import du planning de la semaine via Excel (XLSX)
 * Format attendu dans l'Excel : 
 * | Email Technicien | Nom Hôpital | Ville Hôpital | Adresse Hôpital | Date (YYYY-MM-DD) | Nature Intervention |
 */
adminRouter.post('/planning/import-excel', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier Excel fourni.' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = xlsx.utils.sheet_to_json(worksheet);

    if (!rows || rows.length === 0) {
      return res.status(400).json({ error: 'La feuille Excel est vide.' });
    }

    const results = {
      imported: 0,
      errors: []
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const emailTech = row['Email Technicien'] || row['email_technicien'];
      const hospitalName = row['Nom Hôpital'] || row['nom_hopital'];
      const city = row['Ville Hôpital'] || row['ville'] || 'Non spécifiée';
      const address = row['Adresse Hôpital'] || row['adresse'] || 'Non spécifiée';
      const rawDate = row['Date (YYYY-MM-DD)'] || row['date_intervention'];
      const description = row['Nature Intervention'] || row['description'] || 'Intervention de maintenance';

      if (!emailTech || !hospitalName || !rawDate) {
        results.errors.push(`Ligne ${i + 2}: Champs obligatoires manquants (Email, Hôpital, Date).`);
        continue;
      }

      // 1. Trouver le technicien
      const tech = await prisma.user.findUnique({ where: { email: emailTech.trim().toLowerCase() } });
      if (!tech) {
        results.errors.push(`Ligne ${i + 2}: Aucun technicien trouvé avec l'email ${emailTech}.`);
        continue;
      }

      // 2. Trouver ou créer l'hôpital
      let hospital = await prisma.hospital.findFirst({
        where: { nom: { equals: hospitalName.trim(), mode: 'insensitive' } }
      });

      if (!hospital) {
        hospital = await prisma.hospital.create({
          data: {
            nom: hospitalName.trim(),
            ville: city.trim(),
            adresse: address.trim()
          }
        });
      }

      // 3. Créer la mission
      await prisma.mission.create({
        data: {
          technicienId: tech.id,
          hospitalId: hospital.id,
          dateIntervention: new Date(rawDate),
          descriptionInitiale: description
        }
      });

      results.imported++;
    }

    res.json({
      message: `Import terminé : ${results.imported} missions créées avec succès.`,
      details: results
    });
  } catch (error) {
    console.error('Erreur import Excel:', error);
    res.status(500).json({ error: 'Échec du traitement du fichier Excel.' });
  }
});

/**
 * 4. Export des rapports et frais au format Excel (.xlsx)
 */
adminRouter.get('/export/reports-expenses', async (req, res) => {
  try {
    const missions = await prisma.mission.findMany({
      include: {
        technicien: true,
        hospital: true,
        rapport: true,
        expenses: true
      },
      orderBy: { dateIntervention: 'desc' }
    });

    // Onglet 1 : Synthèse des missions et rapports
    const missionData = missions.map(m => ({
      'ID Mission': m.id,
      'Date': m.dateIntervention.toISOString().split('T')[0],
      'Technicien': m.technicien.nom,
      'Email Technicien': m.technicien.email,
      'Hôpital': m.hospital.nom,
      'Ville': m.hospital.ville,
      'Nature Mission': m.descriptionInitiale,
      'Passage Effectué': m.rapport ? (m.rapport.passageEffectue ? 'OUI' : 'NON') : 'En attente',
      'Statut Résolution': m.rapport ? m.rapport.missionRealisee : 'NON RENSEIGNÉ',
      'Compte-rendu': m.rapport?.description || 'N/A',
      'Matériel Manquant': m.rapport?.materielManquant || 'Aucun',
      'Total Frais (€)': m.expenses.reduce((acc, curr) => acc + Number(curr.montant), 0)
    }));

    // Onglet 2 : Détail exhaustif des frais
    const allExpenses = [];
    missions.forEach(m => {
      m.expenses.forEach(e => {
        allExpenses.push({
          'ID Dépense': e.id,
          'Date Dépense': e.dateDepense.toISOString().split('T')[0],
          'Technicien': m.technicien.nom,
          'Hôpital Lié': m.hospital.nom,
          'Ville': e.ville,
          'Catégorie': e.categorieFrais,
          'Montant (€)': Number(e.montant),
          'Description': e.description || ''
        });
      });
    });

    const wb = xlsx.utils.book_new();
    const wsMissions = xlsx.utils.json_to_sheet(missionData);
    const wsExpenses = xlsx.utils.json_to_sheet(allExpenses);

    xlsx.utils.book_append_sheet(wb, wsMissions, 'Missions et Rapports');
    xlsx.utils.book_append_sheet(wb, wsExpenses, 'Notes de Frais');

    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="rapports_et_frais_export.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    console.error('Erreur export Excel:', error);
    res.status(500).json({ error: 'Échec de la génération de l export Excel.' });
  }
});

