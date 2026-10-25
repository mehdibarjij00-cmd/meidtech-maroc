import prisma from '../config/db.js';

// Récupérer les missions (Dashboard Admin ou Planning Technicien)
export const getMissions = async (req, res) => {
  try {
    const { role, id: userId } = req.user;
    const { dateDebut, dateFin, technicienId } = req.query;

    const whereClause = {};

    // Si technicien, restreint à ses missions uniquement
    if (role === 'TECHNICIEN') {
      whereClause.technicienId = userId;
    } else if (technicienId) {
      whereClause.technicienId = technicienId;
    }

    if (dateDebut && dateFin) {
      whereClause.dateIntervention = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin)
      };
    }

    const missions = await prisma.mission.findMany({
      where: whereClause,
      include: {
        hospital: true,
        technicien: {
          select: { id: true, nom: true, email: true, telephone: true }
        },
        rapport: true,
        frais: true
      },
      orderBy: { dateIntervention: 'asc' }
    });

    res.json(missions);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des missions.', error: error.message });
  }
};

// Créer une mission (Admin)
export const createMission = async (req, res) => {
  try {
    const { technicienId, hospitalId, dateIntervention, descriptionInitiale } = req.body;

    if (!technicienId || !hospitalId || !dateIntervention) {
      return res.status(400).json({ message: 'Technicien, hôpital et date sont requis.' });
    }

    const mission = await prisma.mission.create({
      data: {
        technicienId,
        hospitalId,
        dateIntervention: new Date(dateIntervention),
        descriptionInitiale: descriptionInitiale || 'Intervention programmée'
      },
      include: {
        hospital: true,
        technicien: {
          select: { id: true, nom: true, email: true }
        }
      }
    });

    res.status(201).json(mission);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la création de la mission.', error: error.message });
  }
};

// Obtenir les statistiques du tableau de bord Admin
export const getDashboardStats = async (req, res) => {
  try {
    const totalMissions = await prisma.mission.count();
    const totalReussies = await prisma.rapport.count({ where: { missionRealisee: 'REUSSIE' } });
    const totalPartielles = await prisma.rapport.count({ where: { missionRealisee: 'PARTIELLE' } });
    const totalEchouees = await prisma.rapport.count({ where: { missionRealisee: 'ECHOUEE' } });
    const totalEnAttente = await prisma.mission.count({
      where: {
        rapport: null
      }
    });

    const expenses = await prisma.expense.aggregate({
      _sum: {
        montant: true
      }
    });

    res.json({
      totalMissions,
      reussies: totalReussies,
      partielles: totalPartielles,
      echouees: totalEchouees,
      enAttente: totalEnAttente,
      totalFrais: Number(expenses._sum.montant || 0)
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur récupération statistiques.', error: error.message });
  }
};
