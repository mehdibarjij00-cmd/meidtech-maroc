import * as XLSX from 'xlsx';
import prisma from '../config/db.js';

export const importPlanning = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Veuillez téléverser un fichier Excel (.xlsx ou .xls).' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (!rows || rows.length === 0) {
      return res.status(400).json({ message: 'La feuille de calcul est vide.' });
    }

    const results = [];
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const emailTech = row.EmailTechnicien || row['Email Technicien'];
      const nomHopital = row.NomHopital || row['Nom Hôpital'] || row['Hopital'];
      const ville = row.Ville || 'Ville non spécifiée';
      const adresse = row.Adresse || 'Adresse non spécifiée';
      const dateRaw = row.Date || row['Date Intervention'];
      const description = row.Description || row['Description'] || 'Intervention programmée';

      if (!emailTech || !nomHopital || !dateRaw) {
        errors.push(`Ligne ${i + 2}: Champs obligatoires manquants (EmailTechnicien, NomHopital, Date).`);
        continue;
      }

      const tech = await prisma.user.findUnique({ where: { email: String(emailTech).trim() } });
      if (!tech) {
        errors.push(`Ligne ${i + 2}: Technicien introuvable pour l'email ${emailTech}.`);
        continue;
      }

      let hospital = await prisma.hospital.findFirst({
        where: { nom: String(nomHopital).trim(), ville: String(ville).trim() }
      });

      if (!hospital) {
        hospital = await prisma.hospital.create({
          data: {
            nom: String(nomHopital).trim(),
            ville: String(ville).trim(),
            adresse: String(adresse).trim()
          }
        });
      }

      const mission = await prisma.mission.create({
        data: {
          technicienId: tech.id,
          hospitalId: hospital.id,
          dateIntervention: new Date(dateRaw),
          descriptionInitiale: description
        }
      });

      results.push(mission);
    }

    res.json({
      message: `${results.length} missions créées avec succès.`,
      missionsCount: results.length,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors du traitement du fichier Excel.', error: error.message });
  }
};

export const exportReportsAndExpenses = async (req, res) => {
  try {
    const missions = await prisma.mission.findMany({
      include: {
        technicien: true,
        hospital: true,
        rapport: true,
        frais: true
      },
      orderBy: { dateIntervention: 'desc' }
    });

    const rows = missions.map(m => {
      const totalFrais = m.frais.reduce((acc, f) => acc + Number(f.montant), 0);
      return {
        ID_Mission: m.id,
        Date_Intervention: m.dateIntervention.toISOString().split('T')[0],
        Technicien: m.technicien.nom,
        Email_Technicien: m.technicien.email,
        Hopital: m.hospital.nom,
        Ville: m.hospital.ville,
        Adresse: m.hospital.adresse,
        Passage_Effectue: m.rapport ? (m.rapport.passageEffectue ? 'OUI' : 'NON') : 'NON_RENSEIGNE',
        Statut_Mission: m.rapport ? m.rapport.missionRealisee : 'NON_COMMENCEE',
        Compte_Rendu: m.rapport?.description || '',
        Materiel_Manquant: m.rapport?.materielManquant || '',
        Total_Frais_EUR: totalFrais,
        Details_Frais: m.frais.map(f => `${f.categorieFrais}: ${f.montant}€ (${f.description || ''})`).join(' | ')
      };
    });

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rapports_et_Frais');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="interventions_rapports_frais.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de l\'export Excel.', error: error.message });
  }
};
