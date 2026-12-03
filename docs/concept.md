# Concept : la rigueur statistique du CERN appliquée aux métriques de tous les jours

## Le problème
Les équipes produit, marketing, finance ou ops regardent des dizaines de métriques et de tests A/B. Elles déclarent des « pics », des « victoires » et des « anomalies » qui n’en sont pas :
- **effet de regarder ailleurs** (look-elsewhere effect) : en scannant 50 jours × 20 métriques, un écart à 3σ apparaît par pur hasard ;
- **p-hacking** : on regarde les résultats en continu et on s’arrête quand ça arrange ;
- **incertitudes systématiques ignorées** (saisonnalité, tracking imparfait).

## Ce que fait la physique des particules
Le CERN a résolu exactement ce problème pour découvrir le boson de Higgs (2012) :
- seuil de **5σ** pour une « découverte », 3σ pour une « indication » ;
- correction du **look-elsewhere effect** (significance locale → globale, facteur d’essais, pseudo-expériences) ;
- **analyse en aveugle** : la région du signal est masquée tant que la méthode n’est pas figée ;
- **incertitudes systématiques** comme paramètres de nuisance ;
- recherche de **bosses** (bump hunt) sur un fond lissé.

## Le produit
Une appli web (100 % dans le navigateur : les données ne quittent jamais la machine) qui :
1. importe une série (CSV) ou un test A/B ;
2. ajuste un fond, cherche les excès (bump hunt) et donne la significance locale ET globale ;
3. affiche un « sigma-mètre » : bruit / indication 3σ / découverte 5σ ;
4. propose un mode aveugle (on fige l’analyse avant de lever le voile) ;
5. permet d’ajouter une incertitude systématique et voir la significance fondre ;
6. génère une « note de découverte » exportable ;
7. contient une démo sur de **vraies données ouvertes du CERN** (ATLAS Higgs Challenge 2014, record 328) : on « redécouvre » un excès autour de 125 GeV.

Cible commerciale : équipes growth/produit de PME et start-ups, analystes, data journalistes, enseignants en statistiques. Modèle freemium (gratuit en local, payant : alertes automatiques, connecteurs, rapports d’équipe).
