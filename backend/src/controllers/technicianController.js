import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const technicianRouter = express.Router();

/**
 * 1. Obtenir le planning de la semaine pour le technicien connecté
 */
technicianRouter.get('/my-schedule', async (req, res) => {
  const technicienId = req.user.id; // Injecté par le middleware JWT
  const { weekStart, weekEnd } = req.query;

  try {
    const where = { technicienId };
    if (weekStart && weekEnd) {
      where.dateIntervention = {
        gte: new Date(weekStart),
        lte: new Date(weekEnd)
      };
    }

    const missions = await prisma.mission.findMany({
      where,
      include: {
        hospital: true,
        rapport: true,
        expenses: true
      },
      orderBy: { dateIntervention: 'asc' }
    });

    res.json(missions);
  } catch (error) {
    console.error('Erreur planning technicien:', error);
    res.status(500).json({ error: 'Impossible de récupérer votre planning.' });
  }
});

/**
 * 2. Soumettre ou mettre à jour un rapport d'intervention
 */
technicianRouter.post('/missions/:missionId/report', async (req, res) => {
  const { missionId } = req.params;
  const technicienId = req.user.id;
  const {
    passageEffectue,
    missionRealisee,
    description,
    materielManquant,
    expenses = []
  } = req.body;

  try {
    // Vérification que la mission appartient bien au technicien
    const mission = await prisma.mission.findFirst({
      where: { id: missionId, technicienId }
    });

    if (!mission) {
      return res.status(404).json({ error: 'Mission introuvable ou non autorisée.' });
    }

    // Transaction pour créer/mettre à jour le rapport et enregistrer les frais
    const result = await prisma.$transaction(async (tx) => {
      // 1. Upsert du rapport
      const report = await tx.report.upsert({
        where: { missionId },
        update: {
          passageEffectue: Boolean(passageEffectue),
          missionRealisee,
          description,
          materielManquant: materielManquant || null
        },
        create: {
          missionId,
          passageEffectue: Boolean(passageEffectue),
          missionRealisee,
          description,
          materielManquant: materielManquant || null
        }
      });

      // 2. Mise à jour du statut global de la mission
      await tx.mission.update({
        where: { id: missionId },
        data: {
          statutGeneral: missionRealisee === 'SUCCESS' ? 'COMPLETED' : 'IN_PROGRESS'
        }
      });

      // 3. Enregistrement des frais de déplacement associés
      const createdExpenses = [];
      for (const expense of expenses) {
        if (expense.montant && Number(expense.montant) > 0) {
          const newExp = await tx.expense.create({
            data: {
              technicienId,
              missionId,
              ville: expense.ville,
              categorieFrais: expense.categorieFrais,
              montant: parseFloat(expense.montant),
              description: expense.description || null,
              dateDepense: expense.dateDepense ? new Date(expense.dateDepense) : new Date()
            }
          });
          createdExpenses.push(newExp);
        }
      }

      return { report, createdExpenses };
    });

    res.status(200).json({
      message: 'Rapport et frais enregistrés avec succès.',
      data: result
    });
  } catch (error) {
    console.error('Erreur enregistrement rapport:', error);
    res.status(500).json({ error: 'Échec de la validation du rapport.' });
  }
});

/**
 * 3. Ajouter une note de frais indépendante pour un technicien
 */
technicianRouter.post('/expenses', async (req, res) => {
  const technicienId = req.user.id;
  const { missionId, ville, categorieFrais, montant, description, dateDepense } = req.body;

  try {
    const expense = await prisma.expense.create({
      data: {
        technicienId,
        missionId: missionId || null,
        ville,
        categorieFrais,
        montant: parseFloat(montant),
        description,
        dateDepense: dateDepense ? new Date(dateDepense) : new Date()
      }
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la création de la dépense.' });
  }
});

