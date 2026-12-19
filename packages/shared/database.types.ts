// GÉNÉRÉ par supabase/seed/gen-types.mjs — ne pas éditer à la main.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      agent_actions: {
        Row: {
          id: string
          agent: string
          action: string
          objet_type: string | null
          objet_id: string | null
          input: Json | null
          output: Json | null
          ok: boolean
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          agent: string
          action: string
          objet_type?: string | null
          objet_id?: string | null
          input?: Json | null
          output?: Json | null
          ok?: boolean
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          agent?: string
          action?: string
          objet_type?: string | null
          objet_id?: string | null
          input?: Json | null
          output?: Json | null
          ok?: boolean
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
      anon_noms: {
        Row: {
          mot: string
        }
        Insert: {
          mot: string
        }
        Update: {
          mot?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          value: string
        }
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      appels: {
        Row: {
          id: string
          canal: string
          client_id: string | null
          numero: string | null
          started_at: string
          ended_at: string | null
          duree_sec: number | null
          transcript: string | null
          resume: string | null
          symptome: string | null
          intervention_id: string | null
          meta: Json
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          canal?: string
          client_id?: string | null
          numero?: string | null
          started_at?: string
          ended_at?: string | null
          duree_sec?: number | null
          transcript?: string | null
          resume?: string | null
          symptome?: string | null
          intervention_id?: string | null
          meta?: Json
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          canal?: string
          client_id?: string | null
          numero?: string | null
          started_at?: string
          ended_at?: string | null
          duree_sec?: number | null
          transcript?: string | null
          resume?: string | null
          symptome?: string | null
          intervention_id?: string | null
          meta?: Json
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
      appels_aircall: {
        Row: {
          id: number
          site: string | null
          date_heure: string
          file: string | null
          numero: string | null
          telephone_norm: string | null
          client_id: string | null
          attente_s: number | null
          decroche: boolean | null
          duree_s: number | null
          agent_id: string | null
          motif: string | null
          note: string | null
        }
        Insert: {
          id: number
          site?: string | null
          date_heure: string
          file?: string | null
          numero?: string | null
          telephone_norm?: string | null
          client_id?: string | null
          attente_s?: number | null
          decroche?: boolean | null
          duree_s?: number | null
          agent_id?: string | null
          motif?: string | null
          note?: string | null
        }
        Update: {
          id?: number
          site?: string | null
          date_heure?: string
          file?: string | null
          numero?: string | null
          telephone_norm?: string | null
          client_id?: string | null
          attente_s?: number | null
          decroche?: boolean | null
          duree_s?: number | null
          agent_id?: string | null
          motif?: string | null
          note?: string | null
        }
        Relationships: []
      }
      brain_chunks: {
        Row: {
          id: string
          source_type: string
          source_id: string
          chunk_index: number
          site: string | null
          client_id: string | null
          equipement_id: string | null
          intervention_id: string | null
          date_source: string | null
          titre: string | null
          texte_anonymise: string
          metadata: Json
          embedding: string | null
          est_test: boolean
          created_at: string
        }
        Insert: {
          id?: string
          source_type: string
          source_id: string
          chunk_index?: number
          site?: string | null
          client_id?: string | null
          equipement_id?: string | null
          intervention_id?: string | null
          date_source?: string | null
          titre?: string | null
          texte_anonymise: string
          metadata?: Json
          embedding?: string | null
          est_test?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          source_type?: string
          source_id?: string
          chunk_index?: number
          site?: string | null
          client_id?: string | null
          equipement_id?: string | null
          intervention_id?: string | null
          date_source?: string | null
          titre?: string | null
          texte_anonymise?: string
          metadata?: Json
          embedding?: string | null
          est_test?: boolean
          created_at?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          id: string
          site: string
          source_site: string
          source_id: string | null
          raison_sociale: string
          enseigne: string | null
          segment: string | null
          adresse: string | null
          code_postal: string | null
          ville: string | null
          siret: string | null
          contact: string | null
          telephone: string | null
          telephone_norm: string | null
          email: string | null
          commercial_ref: string | null
          date_creation: string | null
          actif: boolean
          encours_autorise: number | null
          lat: number | null
          lng: number | null
          geocode_score: number | null
          created_at: string
        }
        Insert: {
          id: string
          site: string
          source_site: string
          source_id?: string | null
          raison_sociale: string
          enseigne?: string | null
          segment?: string | null
          adresse?: string | null
          code_postal?: string | null
          ville?: string | null
          siret?: string | null
          contact?: string | null
          telephone?: string | null
          telephone_norm?: string | null
          email?: string | null
          commercial_ref?: string | null
          date_creation?: string | null
          actif?: boolean
          encours_autorise?: number | null
          lat?: number | null
          lng?: number | null
          geocode_score?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          site?: string
          source_site?: string
          source_id?: string | null
          raison_sociale?: string
          enseigne?: string | null
          segment?: string | null
          adresse?: string | null
          code_postal?: string | null
          ville?: string | null
          siret?: string | null
          contact?: string | null
          telephone?: string | null
          telephone_norm?: string | null
          email?: string | null
          commercial_ref?: string | null
          date_creation?: string | null
          actif?: boolean
          encours_autorise?: number | null
          lat?: number | null
          lng?: number | null
          geocode_score?: number | null
          created_at?: string
        }
        Relationships: []
      }
      contrats: {
        Row: {
          id: string
          site: string
          source_site: string
          client_id: string | null
          formule: string | null
          date_debut: string | null
          date_fin: string | null
          reconduction: string | null
          prix_annuel_ht: number | null
          nb_equipements: number | null
          statut: string | null
          dernier_renouvellement: string | null
        }
        Insert: {
          id: string
          site: string
          source_site: string
          client_id?: string | null
          formule?: string | null
          date_debut?: string | null
          date_fin?: string | null
          reconduction?: string | null
          prix_annuel_ht?: number | null
          nb_equipements?: number | null
          statut?: string | null
          dernier_renouvellement?: string | null
        }
        Update: {
          id?: string
          site?: string
          source_site?: string
          client_id?: string | null
          formule?: string | null
          date_debut?: string | null
          date_fin?: string | null
          reconduction?: string | null
          prix_annuel_ht?: number | null
          nb_equipements?: number | null
          statut?: string | null
          dernier_renouvellement?: string | null
        }
        Relationships: []
      }
      couverture_contrat: {
        Row: {
          formule: string
          deplacement_inclus: boolean
          main_oeuvre_incluse: boolean
          pieces_incluses: boolean
          controle_etancheite_inclus: boolean
          source: string
        }
        Insert: {
          formule: string
          deplacement_inclus: boolean
          main_oeuvre_incluse: boolean
          pieces_incluses: boolean
          controle_etancheite_inclus: boolean
          source: string
        }
        Update: {
          formule?: string
          deplacement_inclus?: boolean
          main_oeuvre_incluse?: boolean
          pieces_incluses?: boolean
          controle_etancheite_inclus?: boolean
          source?: string
        }
        Relationships: []
      }
      dataset_items: {
        Row: {
          id: string
          dataset: string
          source_type: string
          source_id: string | null
          site: string | null
          entree: string | null
          label: string | null
          texte_anonymise: string | null
          features: Json
          split: string
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          dataset?: string
          source_type: string
          source_id?: string | null
          site?: string | null
          entree?: string | null
          label?: string | null
          texte_anonymise?: string | null
          features?: Json
          split?: string
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          dataset?: string
          source_type?: string
          source_id?: string | null
          site?: string | null
          entree?: string | null
          label?: string | null
          texte_anonymise?: string | null
          features?: Json
          split?: string
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
      devis: {
        Row: {
          id: string
          site: string
          source_site: string
          client_id: string | null
          client_ref: string | null
          date_demande: string | null
          date_envoi: string | null
          date_reponse: string | null
          origine: string | null
          objet: string | null
          montant_ht: number | null
          statut: string | null
          redige_par: string | null
          intervention_liee: string | null
          valide_at: string | null
          valide_par: string | null
          est_test: boolean
          created_at: string
        }
        Insert: {
          id: string
          site: string
          source_site: string
          client_id?: string | null
          client_ref?: string | null
          date_demande?: string | null
          date_envoi?: string | null
          date_reponse?: string | null
          origine?: string | null
          objet?: string | null
          montant_ht?: number | null
          statut?: string | null
          redige_par?: string | null
          intervention_liee?: string | null
          valide_at?: string | null
          valide_par?: string | null
          est_test?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          site?: string
          source_site?: string
          client_id?: string | null
          client_ref?: string | null
          date_demande?: string | null
          date_envoi?: string | null
          date_reponse?: string | null
          origine?: string | null
          objet?: string | null
          montant_ht?: number | null
          statut?: string | null
          redige_par?: string | null
          intervention_liee?: string | null
          valide_at?: string | null
          valide_par?: string | null
          est_test?: boolean
          created_at?: string
        }
        Relationships: []
      }
      employes: {
        Row: {
          id: string
          site: string
          prenom: string | null
          nom: string | null
          initiales: string | null
          poste: string | null
          service: string | null
          manager_id: string | null
          date_entree: string | null
          date_sortie: string | null
          contrat: string | null
          temps_travail_pct: number | null
          niveau_technique: string | null
          cout_annuel_tranche: string | null
          cout_annuel_estime: number | null
          email: string | null
          est_technicien: boolean
          specialite: string | null
          lat: number | null
          lng: number | null
        }
        Insert: {
          id: string
          site: string
          prenom?: string | null
          nom?: string | null
          initiales?: string | null
          poste?: string | null
          service?: string | null
          manager_id?: string | null
          date_entree?: string | null
          date_sortie?: string | null
          contrat?: string | null
          temps_travail_pct?: number | null
          niveau_technique?: string | null
          cout_annuel_tranche?: string | null
          cout_annuel_estime?: number | null
          email?: string | null
          est_technicien?: boolean
          specialite?: string | null
          lat?: number | null
          lng?: number | null
        }
        Update: {
          id?: string
          site?: string
          prenom?: string | null
          nom?: string | null
          initiales?: string | null
          poste?: string | null
          service?: string | null
          manager_id?: string | null
          date_entree?: string | null
          date_sortie?: string | null
          contrat?: string | null
          temps_travail_pct?: number | null
          niveau_technique?: string | null
          cout_annuel_tranche?: string | null
          cout_annuel_estime?: number | null
          email?: string | null
          est_technicien?: boolean
          specialite?: string | null
          lat?: number | null
          lng?: number | null
        }
        Relationships: []
      }
      equipements: {
        Row: {
          id: string
          client_id: string
          site: string
          type: string | null
          famille: string | null
          marque: string | null
          modele: string | null
          numero_serie: string | null
          date_mise_en_service: string | null
          vendu_par_brevane: boolean | null
          fluide: string | null
          charge_kg: number | null
          contrat_id: string | null
          dernier_controle_etancheite: string | null
          localisation: string | null
        }
        Insert: {
          id: string
          client_id: string
          site: string
          type?: string | null
          famille?: string | null
          marque?: string | null
          modele?: string | null
          numero_serie?: string | null
          date_mise_en_service?: string | null
          vendu_par_brevane?: boolean | null
          fluide?: string | null
          charge_kg?: number | null
          contrat_id?: string | null
          dernier_controle_etancheite?: string | null
          localisation?: string | null
        }
        Update: {
          id?: string
          client_id?: string
          site?: string
          type?: string | null
          famille?: string | null
          marque?: string | null
          modele?: string | null
          numero_serie?: string | null
          date_mise_en_service?: string | null
          vendu_par_brevane?: boolean | null
          fluide?: string | null
          charge_kg?: number | null
          contrat_id?: string | null
          dernier_controle_etancheite?: string | null
          localisation?: string | null
        }
        Relationships: []
      }
      factures: {
        Row: {
          id: string
          site: string
          source_site: string
          source_id: string | null
          client_id: string | null
          client_libelle: string | null
          nature: string | null
          intervention_id: string | null
          contrat_id: string | null
          montant_ht: number
          tva: number | null
          montant_ttc: number | null
          date_facture: string | null
          date_echeance: string | null
          date_reglement: string | null
          nb_relances: number | null
          created_at: string
          statut: string
          source: string
          lignes: Json | null
          methode: string | null
          valide_at: string | null
          valide_par: string | null
          est_test: boolean
        }
        Insert: {
          id: string
          site: string
          source_site: string
          source_id?: string | null
          client_id?: string | null
          client_libelle?: string | null
          nature?: string | null
          intervention_id?: string | null
          contrat_id?: string | null
          montant_ht: number
          tva?: number | null
          montant_ttc?: number | null
          date_facture?: string | null
          date_echeance?: string | null
          date_reglement?: string | null
          nb_relances?: number | null
          created_at?: string
          statut?: string
          source?: string
          lignes?: Json | null
          methode?: string | null
          valide_at?: string | null
          valide_par?: string | null
          est_test?: boolean
        }
        Update: {
          id?: string
          site?: string
          source_site?: string
          source_id?: string | null
          client_id?: string | null
          client_libelle?: string | null
          nature?: string | null
          intervention_id?: string | null
          contrat_id?: string | null
          montant_ht?: number
          tva?: number | null
          montant_ttc?: number | null
          date_facture?: string | null
          date_echeance?: string | null
          date_reglement?: string | null
          nb_relances?: number | null
          created_at?: string
          statut?: string
          source?: string
          lignes?: Json | null
          methode?: string | null
          valide_at?: string | null
          valide_par?: string | null
          est_test?: boolean
        }
        Relationships: []
      }
      interventions: {
        Row: {
          id: string
          site: string
          source_site: string
          source_id: string | null
          source_file: string | null
          client_id: string | null
          equipement_id: string | null
          materiel_libre: string | null
          type: string | null
          priorite: string | null
          canal: string | null
          symptome: string | null
          technicien_id: string | null
          tech_initiales: string | null
          date_demande: string | null
          date_prevue: string | null
          creneau: string | null
          debut: string | null
          trajet_min: number | null
          duree_min: number | null
          statut: string
          resultat: string | null
          code_panne: string | null
          compte_rendu: string | null
          rapport: string | null
          contrat_id: string | null
          intervention_origine: string | null
          nb_equipements: number | null
          piece_attendue: string | null
          notes_dispatch: string | null
          saisi_le: string | null
          panne_predite: string | null
          confiance: number | null
          cree_par: string
          validee_at: string | null
          validee_par: string | null
          created_at: string
          updated_at: string
          est_test: boolean
          proposition: Json | null
        }
        Insert: {
          id: string
          site: string
          source_site: string
          source_id?: string | null
          source_file?: string | null
          client_id?: string | null
          equipement_id?: string | null
          materiel_libre?: string | null
          type?: string | null
          priorite?: string | null
          canal?: string | null
          symptome?: string | null
          technicien_id?: string | null
          tech_initiales?: string | null
          date_demande?: string | null
          date_prevue?: string | null
          creneau?: string | null
          debut?: string | null
          trajet_min?: number | null
          duree_min?: number | null
          statut: string
          resultat?: string | null
          code_panne?: string | null
          compte_rendu?: string | null
          rapport?: string | null
          contrat_id?: string | null
          intervention_origine?: string | null
          nb_equipements?: number | null
          piece_attendue?: string | null
          notes_dispatch?: string | null
          saisi_le?: string | null
          panne_predite?: string | null
          confiance?: number | null
          cree_par?: string
          validee_at?: string | null
          validee_par?: string | null
          created_at?: string
          updated_at?: string
          est_test?: boolean
          proposition?: Json | null
        }
        Update: {
          id?: string
          site?: string
          source_site?: string
          source_id?: string | null
          source_file?: string | null
          client_id?: string | null
          equipement_id?: string | null
          materiel_libre?: string | null
          type?: string | null
          priorite?: string | null
          canal?: string | null
          symptome?: string | null
          technicien_id?: string | null
          tech_initiales?: string | null
          date_demande?: string | null
          date_prevue?: string | null
          creneau?: string | null
          debut?: string | null
          trajet_min?: number | null
          duree_min?: number | null
          statut?: string
          resultat?: string | null
          code_panne?: string | null
          compte_rendu?: string | null
          rapport?: string | null
          contrat_id?: string | null
          intervention_origine?: string | null
          nb_equipements?: number | null
          piece_attendue?: string | null
          notes_dispatch?: string | null
          saisi_le?: string | null
          panne_predite?: string | null
          confiance?: number | null
          cree_par?: string
          validee_at?: string | null
          validee_par?: string | null
          created_at?: string
          updated_at?: string
          est_test?: boolean
          proposition?: Json | null
        }
        Relationships: []
      }
      medias: {
        Row: {
          id: string
          intervention_id: string | null
          type: string
          storage_bucket: string
          storage_path: string
          duree_sec: number | null
          contexte: Json
          created_by: string | null
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          intervention_id?: string | null
          type: string
          storage_bucket?: string
          storage_path: string
          duree_sec?: number | null
          contexte?: Json
          created_by?: string | null
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          intervention_id?: string | null
          type?: string
          storage_bucket?: string
          storage_path?: string
          duree_sec?: number | null
          contexte?: Json
          created_by?: string | null
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          canal: string
          direction: string
          client_id: string | null
          numero: string | null
          texte: string | null
          media_url: string | null
          intervention_id: string | null
          appel_id: string | null
          meta: Json
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          canal?: string
          direction: string
          client_id?: string | null
          numero?: string | null
          texte?: string | null
          media_url?: string | null
          intervention_id?: string | null
          appel_id?: string | null
          meta?: Json
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          canal?: string
          direction?: string
          client_id?: string | null
          numero?: string | null
          texte?: string | null
          media_url?: string | null
          intervention_id?: string | null
          appel_id?: string | null
          meta?: Json
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
      model_runs: {
        Row: {
          id: string
          model: string
          version: string | null
          params: Json
          metrics: Json
          n_train: number | null
          n_test: number | null
          accuracy: number | null
          weights_path: string | null
          created_at: string
        }
        Insert: {
          id?: string
          model: string
          version?: string | null
          params?: Json
          metrics?: Json
          n_train?: number | null
          n_test?: number | null
          accuracy?: number | null
          weights_path?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          model?: string
          version?: string | null
          params?: Json
          metrics?: Json
          n_train?: number | null
          n_test?: number | null
          accuracy?: number | null
          weights_path?: string | null
          created_at?: string
        }
        Relationships: []
      }
      pieces: {
        Row: {
          ref: string
          libelle: string | null
          famille: string | null
          marque: string | null
          prix_achat_ht: number | null
          prix_vente_ht: number | null
          stock_gennevilliers: number | null
          stock_venissieux: number | null
          seuil_reappro: number | null
        }
        Insert: {
          ref: string
          libelle?: string | null
          famille?: string | null
          marque?: string | null
          prix_achat_ht?: number | null
          prix_vente_ht?: number | null
          stock_gennevilliers?: number | null
          stock_venissieux?: number | null
          seuil_reappro?: number | null
        }
        Update: {
          ref?: string
          libelle?: string | null
          famille?: string | null
          marque?: string | null
          prix_achat_ht?: number | null
          prix_vente_ht?: number | null
          stock_gennevilliers?: number | null
          stock_venissieux?: number | null
          seuil_reappro?: number | null
        }
        Relationships: []
      }
      pieces_utilisees: {
        Row: {
          id: number
          intervention_id: string
          ref_piece: string | null
          quantite: number | null
          origine: string | null
          source: string
        }
        Insert: {
          id: number
          intervention_id: string
          ref_piece?: string | null
          quantite?: number | null
          origine?: string | null
          source?: string
        }
        Update: {
          id?: number
          intervention_id?: string
          ref_piece?: string | null
          quantite?: number | null
          origine?: string | null
          source?: string
        }
        Relationships: []
      }
      planning: {
        Row: {
          date: string
          technicien_id: string
          statut: string
          astreinte: boolean
        }
        Insert: {
          date: string
          technicien_id: string
          statut: string
          astreinte?: boolean
        }
        Update: {
          date?: string
          technicien_id?: string
          statut?: string
          astreinte?: boolean
        }
        Relationships: []
      }
      rapports: {
        Row: {
          id: string
          intervention_id: string
          technicien_id: string | null
          panne_constatee: string | null
          code_panne: string | null
          resultat: string | null
          pieces: Json
          texte: string | null
          dicte: boolean
          duree_min: number | null
          created_at: string
          est_test: boolean
          facture_id: string | null
        }
        Insert: {
          id?: string
          intervention_id: string
          technicien_id?: string | null
          panne_constatee?: string | null
          code_panne?: string | null
          resultat?: string | null
          pieces?: Json
          texte?: string | null
          dicte?: boolean
          duree_min?: number | null
          created_at?: string
          est_test?: boolean
          facture_id?: string | null
        }
        Update: {
          id?: string
          intervention_id?: string
          technicien_id?: string | null
          panne_constatee?: string | null
          code_panne?: string | null
          resultat?: string | null
          pieces?: Json
          texte?: string | null
          dicte?: boolean
          duree_min?: number | null
          created_at?: string
          est_test?: boolean
          facture_id?: string | null
        }
        Relationships: []
      }
      roles: {
        Row: {
          id: string
          libelle: string
          description: string | null
        }
        Insert: {
          id: string
          libelle: string
          description?: string | null
        }
        Update: {
          id?: string
          libelle?: string
          description?: string | null
        }
        Relationships: []
      }
      sites: {
        Row: {
          id: string
          nom: string
          agence: string
          adresse: string | null
          lat: number | null
          lng: number | null
        }
        Insert: {
          id: string
          nom: string
          agence: string
          adresse?: string | null
          lat?: number | null
          lng?: number | null
        }
        Update: {
          id?: string
          nom?: string
          agence?: string
          adresse?: string | null
          lat?: number | null
          lng?: number | null
        }
        Relationships: []
      }
      tarifs: {
        Row: {
          site: string
          cle: string
          valeur: number
          unite: string | null
          libelle: string | null
          source: string
        }
        Insert: {
          site: string
          cle: string
          valeur: number
          unite?: string | null
          libelle?: string | null
          source: string
        }
        Update: {
          site?: string
          cle?: string
          valeur?: number
          unite?: string | null
          libelle?: string | null
          source?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          id: string
          auth_user_id: string | null
          nom: string
          role: string
          site: string | null
          technicien_id: string | null
          demo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          auth_user_id?: string | null
          nom: string
          role: string
          site?: string | null
          technicien_id?: string | null
          demo?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          auth_user_id?: string | null
          nom?: string
          role?: string
          site?: string | null
          technicien_id?: string | null
          demo?: boolean
          created_at?: string
        }
        Relationships: []
      }
      validations: {
        Row: {
          id: string
          objet_type: string
          objet_id: string
          decision: string
          duree_sec: number | null
          user_id: string | null
          role: string | null
          site: string | null
          avant: Json | null
          apres: Json | null
          commentaire: string | null
          prediction_modele: Json | null
          created_at: string
          est_test: boolean
        }
        Insert: {
          id?: string
          objet_type: string
          objet_id: string
          decision: string
          duree_sec?: number | null
          user_id?: string | null
          role?: string | null
          site?: string | null
          avant?: Json | null
          apres?: Json | null
          commentaire?: string | null
          prediction_modele?: Json | null
          created_at?: string
          est_test?: boolean
        }
        Update: {
          id?: string
          objet_type?: string
          objet_id?: string
          decision?: string
          duree_sec?: number | null
          user_id?: string | null
          role?: string | null
          site?: string | null
          avant?: Json | null
          apres?: Json | null
          commentaire?: string | null
          prediction_modele?: Json | null
          created_at?: string
          est_test?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      techniciens: {
        Row: {
          id: string | null
          site: string | null
          prenom: string | null
          nom: string | null
          initiales: string | null
          poste: string | null
          service: string | null
          manager_id: string | null
          date_entree: string | null
          date_sortie: string | null
          contrat: string | null
          temps_travail_pct: number | null
          niveau_technique: string | null
          cout_annuel_tranche: string | null
          cout_annuel_estime: number | null
          email: string | null
          est_technicien: boolean | null
          specialite: string | null
          lat: number | null
          lng: number | null
        }
        Relationships: []
      }
      v_admin_hours: {
        Row: {
          section: string | null
          ordre: number | null
          indicateur: string | null
          libelle: string | null
          nombre: number | null
          heures: number | null
          heures_par_an: number | null
          methode: string | null
        }
        Relationships: []
      }
      v_brain_coverage: {
        Row: {
          source_type: string | null
          site: string | null
          a_indexer: number | null
          indexes: number | null
          couverture: number | null
        }
        Relationships: []
      }
      v_brain_interventions_raw: {
        Row: {
          source_type: string | null
          source_id: string | null
          chunk_index: number | null
          site: string | null
          client_id: string | null
          equipement_id: string | null
          intervention_id: string | null
          date_source: string | null
          titre: string | null
          texte_brut: string | null
          metadata: Json | null
          source_site: string | null
          est_test: boolean | null
        }
        Relationships: []
      }
      v_brain_sources: {
        Row: {
          source_type: string | null
          source_id: string | null
          chunk_index: number | null
          site: string | null
          client_id: string | null
          equipement_id: string | null
          intervention_id: string | null
          date_source: string | null
          titre: string | null
          texte_anonymise: string | null
          metadata: Json | null
        }
        Relationships: []
      }
      v_cout_techniciens_site: {
        Row: {
          site: string | null
          nb_techniciens: number | null
          cout_techniciens_fenetre: number | null
          heures_terrain: number | null
          cout_horaire_complet: number | null
          cout_horaire_paye_moyen: number | null
        }
        Relationships: []
      }
      v_delais: {
        Row: {
          site: string | null
          type: string | null
          nb_interventions: number | null
          delai_intervention_median_j: number | null
          delai_intervention_moyen_j: number | null
          delai_facturation_median_j: number | null
          delai_facturation_moyen_j: number | null
          delai_facturation_p90_j: number | null
          part_facturee_apres_6_semaines: number | null
          part_non_facturee: number | null
        }
        Relationships: []
      }
      v_factures_brouillon: {
        Row: {
          id: string | null
          site: string | null
          intervention_id: string | null
          client_id: string | null
          raison_sociale: string | null
          montant_ht: number | null
          tva: number | null
          montant_ttc: number | null
          lignes: Json | null
          methode: string | null
          created_at: string | null
          libelle_statut: string | null
        }
        Relationships: []
      }
      v_flux_argent: {
        Row: {
          vue: string | null
          source: string | null
          cible: string | null
          montant: number | null
          estime: boolean | null
          niveau: number | null
        }
        Relationships: []
      }
      v_interventions_finance: {
        Row: {
          id: string | null
          site: string | null
          source_site: string | null
          client_id: string | null
          equipement_id: string | null
          technicien_id: string | null
          type: string | null
          priorite: string | null
          canal: string | null
          statut: string | null
          resultat: string | null
          code_panne: string | null
          rapport: string | null
          date_demande: string | null
          date_intervention: string | null
          mois: string | null
          sous_contrat: boolean | null
          facturable_attendu: boolean | null
          duree_min: number | null
          trajet_min: number | null
          trajet_impute: boolean | null
          heures_terrain: number | null
          cout_horaire: number | null
          cout_mo: number | null
          cout_pieces: number | null
          ca_ht: number | null
          nb_factures: number | null
          impaye_ht: number | null
          date_facture: string | null
          delai_intervention_j: number | null
          delai_facturation_j: number | null
          statut_facturation: string | null
          marge_directe: number | null
          panne_predite: string | null
          confiance: number | null
          cree_par: string | null
        }
        Relationships: []
      }
      v_interventions_finance_live: {
        Row: {
          id: string | null
          site: string | null
          source_site: string | null
          client_id: string | null
          equipement_id: string | null
          technicien_id: string | null
          type: string | null
          priorite: string | null
          canal: string | null
          statut: string | null
          resultat: string | null
          code_panne: string | null
          rapport: string | null
          date_demande: string | null
          date_intervention: string | null
          mois: string | null
          sous_contrat: boolean | null
          facturable_attendu: boolean | null
          duree_min: number | null
          trajet_min: number | null
          trajet_impute: boolean | null
          heures_terrain: number | null
          cout_horaire: number | null
          cout_mo: number | null
          cout_pieces: number | null
          ca_ht: number | null
          nb_factures: number | null
          impaye_ht: number | null
          date_facture: string | null
          delai_intervention_j: number | null
          delai_facturation_j: number | null
          statut_facturation: string | null
          marge_directe: number | null
          panne_predite: string | null
          confiance: number | null
          cree_par: string | null
        }
        Relationships: []
      }
      v_kpi_ceo: {
        Row: {
          ca_total_ht: number | null
          ca_sav_ht: number | null
          marge_directe: number | null
          impaye_ht: number | null
          nb_non_facturees: number | null
          non_facture_lyon_estime: number | null
          interventions_creees_par_agents: number | null
          validations_bureau: number | null
          secondes_validation: number | null
          nb_factures_brouillon: number | null
          factures_brouillon_ht: number | null
        }
        Relationships: []
      }
      v_marge_client: {
        Row: {
          client_id: string | null
          raison_sociale: string | null
          site: string | null
          segment: string | null
          ville: string | null
          contrat_actif: boolean | null
          nb_interventions: number | null
          ca_total_ht: number | null
          cout_interventions: number | null
          marge_directe: number | null
          impaye_ht: number | null
          max_relances: number | null
          nb_non_facturees: number | null
          nb_revisites: number | null
        }
        Relationships: []
      }
      v_marge_panne: {
        Row: {
          site: string | null
          code_panne: string | null
          nb_interventions: number | null
          ca_ht: number | null
          cout_mo: number | null
          cout_pieces: number | null
          marge_directe: number | null
          marge_moyenne: number | null
          taux_piece_a_commander: number | null
          taux_resolution: number | null
          duree_moyenne_min: number | null
        }
        Relationships: []
      }
      v_marge_site: {
        Row: {
          site: string | null
          nb_factures: number | null
          nb_interventions: number | null
          ca_total_ht: number | null
          ca_sav_ht: number | null
          ca_interventions_ht: number | null
          ca_contrats_ht: number | null
          ca_installations_ht: number | null
          impaye_ht: number | null
          heures_terrain: number | null
          nb_techniciens: number | null
          cout_mo: number | null
          cout_pieces: number | null
          marge_directe: number | null
          taux_marge_directe: number | null
          ca_sav_par_heure_terrain: number | null
          cout_horaire_complet: number | null
          cout_horaire_paye_moyen: number | null
          nb_facturables: number | null
          nb_non_facturees: number | null
        }
        Relationships: []
      }
      v_marge_technicien: {
        Row: {
          technicien_id: string | null
          nom: string | null
          site: string | null
          specialite: string | null
          niveau_technique: string | null
          nb_interventions: number | null
          heures_terrain: number | null
          ca_ht: number | null
          cout_mo: number | null
          cout_pieces: number | null
          marge_directe: number | null
          taux_resolution: number | null
          taux_piece_a_commander: number | null
          part_revisites: number | null
          part_rapports_papier: number | null
        }
        Relationships: []
      }
      v_utilisation_techniciens: {
        Row: {
          technicien_id: string | null
          nom: string | null
          site: string | null
          specialite: string | null
          jours_travailles: number | null
          jours_conge: number | null
          jours_absence: number | null
          nb_interventions: number | null
          heures_terrain: number | null
          heures_sur_site: number | null
          heures_trajet: number | null
          heures_capacite: number | null
          taux_utilisation: number | null
          interventions_par_jour: number | null
          initiales_ambigues: boolean | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_proposition: {
        Args: {
          p_intervention_id: string
          p_role?: string | null
          p_duree_sec?: number | null
          p_user_id?: string | null
          p_technicien_id?: string | null
          p_date?: string | null
          p_creneau?: string | null
        }
        Returns: Database['public']['Tables']['interventions']['Row']
      }
      add_media: {
        Args: {
          p_intervention_id: string
          p_type: string
          p_storage_path: string
          p_duree_sec?: number | null
          p_contexte?: Json | null
          p_created_by?: string | null
          p_bucket?: string | null
        }
        Returns: Database['public']['Tables']['medias']['Row']
      }
      anonymize_text: {
        Args: {
          p_text: string
        }
        Returns: string
      }
      assign_tech: {
        Args: {
          p_intervention_id: string
          p_technicien_id: string
          p_date: string
          p_creneau: string
          p_par?: string | null
        }
        Returns: Database['public']['Tables']['interventions']['Row']
      }
      context_for: {
        Args: {
          p_intervention_id: string
        }
        Returns: Json
      }
      create_intervention: {
        Args: {
          p_client_id: string
          p_symptome: string
          p_equipement_id?: string | null
          p_type?: string | null
          p_priorite?: string | null
          p_canal?: string | null
          p_panne_predite?: string | null
          p_confiance?: number | null
          p_cree_par?: string | null
          p_appel_id?: string | null
          p_notes?: string | null
        }
        Returns: Database['public']['Tables']['interventions']['Row']
      }
      demo_today: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      distance_km: {
        Args: {
          lat1: number
          lng1: number
          lat2: number
          lng2: number
        }
        Returns: number
      }
      find_client: {
        Args: {
          p_query?: string | null
          p_telephone?: string | null
          p_site?: string | null
          p_limit?: number | null
          p_agent?: string | null
        }
        Returns: {
            id: string | null
            site: string | null
            raison_sociale: string | null
            enseigne: string | null
            adresse: string | null
            code_postal: string | null
            ville: string | null
            telephone: string | null
            segment: string | null
            nb_equipements: number | null
            score: number | null
            match: string | null
          }[]
      }
      log_validation: {
        Args: {
          p_objet_type: string
          p_objet_id: string
          p_decision: string
          p_duree_sec?: number | null
          p_role?: string | null
          p_user_id?: string | null
          p_avant?: Json | null
          p_apres?: Json | null
          p_commentaire?: string | null
          p_prediction_modele?: Json | null
        }
        Returns: Database['public']['Tables']['validations']['Row']
      }
      match_brain_chunks: {
        Args: {
          p_embedding: string
          p_match_count?: number | null
          p_site?: string | null
          p_equipement_id?: string | null
          p_client_id?: string | null
          p_include_tests?: boolean | null
        }
        Returns: {
            id: string | null
            source_type: string | null
            source_id: string | null
            chunk_index: number | null
            site: string | null
            client_id: string | null
            equipement_id: string | null
            intervention_id: string | null
            date_source: string | null
            titre: string | null
            texte_anonymise: string | null
            metadata: Json | null
            similarity: number | null
          }[]
      }
      propose_and_store: {
        Args: {
          p_intervention_id: string
          p_date_debut?: string | null
          p_jours?: number | null
          p_agent?: string | null
        }
        Returns: Json
      }
      propose_slot: {
        Args: {
          p_intervention_id: string
          p_date_debut?: string | null
          p_jours?: number | null
          p_limit?: number | null
          p_agent?: string | null
        }
        Returns: {
            technicien_id: string | null
            technicien_nom: string | null
            specialite: string | null
            date: string | null
            creneau: string | null
            distance_km: number | null
            charge_jour: number | null
            planning_connu: boolean | null
            score: number | null
          }[]
      }
      tarif: {
        Args: {
          p_site: string
          p_cle: string
        }
        Returns: number
      }
      write_report: {
        Args: {
          p_intervention_id: string
          p_panne_constatee: string
          p_code_panne?: string | null
          p_resultat?: string | null
          p_texte?: string | null
          p_pieces?: Json | null
          p_technicien_id?: string | null
          p_dicte?: boolean | null
          p_duree_min?: number | null
        }
        Returns: Database['public']['Tables']['rapports']['Row']
      }
    }
    Enums: {}
    CompositeTypes: {}
  }
}

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row'];
export type FunctionArgs<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Args'];
export type FunctionReturns<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Returns'];
