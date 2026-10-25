import prisma from '../config/db.js';

// Soumettre ou mettre à jour un rapport et ses notes de frais
export const submitReportAndExpenses = async (req, res) => {
  try {
    const { missionId } = req.params;
    const { passageEffectue, missionRealisee, description, materielManquant, frais } = req.body;
    const userId = req.user.id;

    // Vérifier que la mission existe
    const mission = await prisma.mission.findUnique({
      where: { id: missionId },
      include: { hospital: true }
    });

    if (!mission) {
      return res.status(404).json({ message: 'Mission introuvable.' });
    }

    // Sécurité: Si c'est un technicien, il ne peut modifier que sa propre mission
    if (req.user.role === 'TECHNICIEN' && mission.technicienId !== userId) {
      return res.status(403).json({ message: 'Vous ne pouvez pas modifier le rapport d\'un autre technicien.' });
    }

    // 1. Enregistrement ou mise à jour du Rapport
    const rapport = await prisma.rapport.upsert({
      where: { missionId },
      update: {
        passageEffectue: Boolean(passageEffectue),
        missionRealisee: missionRealisee || 'NON_COMMENCEE',
        description: description || '',
        materielManquant: materielManquant || null,
        dateSoumission: new Date()
      },
      create: {
        missionId,
        passageEffectue: Boolean(passageEffectue),
        missionRealisee: missionRealisee || 'NON_COMMENCEE',
        description: description || '',
        materielManquant: materielManquant || null
      }
    });

    // 2. Gestion des Frais
    if (Array.isArray(frais) && frais.length > 0) {
      // Supprimer les anciens frais pour cette mission afin d'éviter les doublons lors des rééditions
      await prisma.expense.deleteMany({
        where: { missionId }
      });

      const fraisData = frais.map(f => ({
        technicienId: mission.technicienId,
        missionId: mission.id,
        ville: f.ville || mission.hospital.ville || 'Non précisée',
        montant: parseFloat(f.montant) || 0,
        categorieFrais: f.categorieFrais || 'AUTRE',
        description: f.description || ''
      }));

      await prisma.expense.createMany({
        data: fraisData
      });
    }

    const updatedMission = await prisma.mission.findUnique({
      where: { id: missionId },
      include: {
        hospital: true,
        rapport: true,
        frais: true
      }
    });

    res.json({
      message: 'Rapport et frais enregistrés avec succès.',
      mission: updatedMission,
      rapport
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la soumission du rapport.', error: error.message });
  }
};
