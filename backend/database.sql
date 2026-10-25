-- =====================================================================
-- Base de Données : MediTech Dispatch (Compatible MySQL & phpMyAdmin)
-- =====================================================================

-- Modification pour compatibilité Aiven MySQL Cloud (pas de CREATE DATABASE)
-- Les tables seront créées directement dans 'defaultdb' fourni par Aiven.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `vehicules_trajets`;
DROP TABLE IF EXISTS `frais`;
DROP TABLE IF EXISTS `missions`;
DROP TABLE IF EXISTS `hospitals`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Table Users (Super Administrateur & Techniciens créés par l'Admin)
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'technicien') NOT NULL DEFAULT 'technicien',
  `telephone` VARCHAR(30) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Table Hospitals (Coordonnées GPS & Contact Biomédical)
CREATE TABLE `hospitals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(180) NOT NULL,
  `adresse` VARCHAR(255) NOT NULL,
  `localisation_gps` VARCHAR(255) NULL COMMENT 'Lien Google Maps ou coordonnees lat,lng',
  `contact_phone` VARCHAR(50) NOT NULL COMMENT 'Contact responsable ou equipe biomedicale',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Table Missions (Interventions avec document facultatif & motif d'échec)
CREATE TABLE `missions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tech_id` INT NOT NULL,
  `hospital_id` INT NOT NULL,
  `date` DATE NOT NULL,
  `description` TEXT NOT NULL,
  `statut` ENUM('realisee', 'echouee', 'non_realisee') NOT NULL DEFAULT 'non_realisee',
  `motif_echec` TEXT NULL COMMENT 'Obligatoire en cas d echec ou probleme',
  `document_intervention` VARCHAR(255) NULL COMMENT 'Fichier/photo PV d intervention signe facultatif',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_missions_tech` FOREIGN KEY (`tech_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_missions_hospital` FOREIGN KEY (`hospital_id`) REFERENCES `hospitals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Table Frais (Dépenses & Justificatifs / Reçus uploadees)
CREATE TABLE `frais` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tech_id` INT NOT NULL,
  `mission_id` INT NULL,
  `montant` DECIMAL(10,2) NOT NULL,
  `type` ENUM('hebergement', 'repas', 'transport', 'peage', 'autre') NOT NULL DEFAULT 'repas',
  `fichier_justificatif` VARCHAR(255) NULL COMMENT 'Chemin URL du ticket de caisse ou recu',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_frais_tech` FOREIGN KEY (`tech_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_frais_mission` FOREIGN KEY (`mission_id`) REFERENCES `missions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Table Vehicules_Trajets (Suivi kilométrique avant/après)
CREATE TABLE `vehicules_trajets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tech_id` INT NOT NULL,
  `mission_id` INT NOT NULL,
  `km_avant` INT NOT NULL COMMENT 'Kilometrage au depart',
  `km_apres` INT NULL COMMENT 'Kilometrage au retour',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_trajets_tech` FOREIGN KEY (`tech_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_trajets_mission` FOREIGN KEY (`mission_id`) REFERENCES `missions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Données initiales
INSERT INTO `users` (`id`, `nom`, `email`, `password`, `role`, `telephone`) VALUES
(1, 'Super Administrateur', 'admin@meditech.fr', '$2a$10$w8T0e9U9UeY4tIeEKnPaeO7M8tL61/O9W40Hw4g5Y/P2U.Wk5Jgma', 'admin', '01 40 50 60 70'),
(2, 'Lucas Dupont', 'lucas.dupont@meditech.fr', '$2a$10$w8T0e9U9UeY4tIeEKnPaeO7M8tL61/O9W40Hw4g5Y/P2U.Wk5Jgma', 'technicien', '06 12 34 56 78');

INSERT INTO `hospitals` (`id`, `nom`, `adresse`, `localisation_gps`, `contact_phone`) VALUES
(1, 'CHRU Morvan - Brest', '5 Avenue Foch, 29200 Brest', 'https://maps.google.com/?q=48.3905,-4.4862', '02 98 22 34 00 (Mme Kervella - Biomédical)'),
(2, 'Hôpital Saint-Louis - Paris', '1 Avenue Claude Vellefaux, 75010 Paris', 'https://maps.google.com/?q=48.8741,2.3686', '01 42 49 49 49 (M. Bernard - Resp. Réseau)'),
(3, 'CHU Purpan - Toulouse', 'Place du Dr Joseph Baylac, 31300 Toulouse', 'https://maps.google.com/?q=43.6067,1.4018', '05 61 77 22 33 (Ingénierie Biomédicale)');

INSERT INTO `missions` (`id`, `tech_id`, `hospital_id`, `date`, `description`, `statut`, `motif_echec`, `document_intervention`) VALUES
(1, 2, 1, '2026-10-26', 'Remplacement switch baie radiologie et test redondance onduleurs', 'realisee', NULL, '/uploads/justificatifs/pv_recette_chru.pdf'),
(2, 2, 2, '2026-10-27', 'Mise à niveau firmware des stations de consultation cardiologie', 'echouee', 'Accès au local technique verrouillé par la sécurité de garde, badge non programmé.', NULL),
(3, 2, 3, '2026-10-29', 'Audit câblage réseau et installation baie bloc opératoire', 'non_realisee', NULL, NULL);

INSERT INTO `vehicules_trajets` (`id`, `tech_id`, `mission_id`, `km_avant`, `km_apres`) VALUES
(1, 2, 1, 142350, 142435);
