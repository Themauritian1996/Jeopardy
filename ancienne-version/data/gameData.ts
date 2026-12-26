import { Category } from '../types.ts';

export const GAME_DATA: Category[] = [
  {
    title: 'Films',
    questions: [
      { id: 'f1', points: 100, question: 'Quel film a remporté l\'Oscar du meilleur film en 2020?', answer: 'Parasite', },
      { id: 'f2', points: 200, question: 'Qui a réalisé la trilogie "The Dark Knight"?', answer: 'Christopher Nolan', },
      { id: 'f3', points: 300, question: 'Dans "Pulp Fiction", que contient la mystérieuse mallette?', answer: 'Le contenu n\'est jamais révélé, c\'est un MacGuffin', },
      { id: 'f4', points: 400, question: 'Quel est le nom du vaisseau dans "Alien"?', answer: 'Le Nostromo', media: { type: 'image', url: 'https://picsum.photos/seed/nostromo/800/400' } },
      { id: 'f5', points: 500, question: 'Combien de films composent la saga "Harry Potter"?', answer: '8 films', },
    ],
  },
  {
    title: 'Sports',
    questions: [
      { id: 's1', points: 100, question: 'Dans quel sport utilise-t-on un "birdie"?', answer: 'Badminton', },
      { id: 's2', points: 200, question: 'Combien de joueurs y a-t-il dans une équipe de basketball sur le terrain?', answer: '5', },
      { id: 's3', points: 300, question: 'Quel pays a remporté la première Coupe du Monde de la FIFA en 1930?', answer: 'L\'Uruguay', },
      { id: 's4', points: 400, question: 'Qui détient le record du monde du 100m sprint masculin?', answer: 'Usain Bolt', media: { type: 'image', url: 'https://picsum.photos/seed/bolt/800/400' } },
      { id: 's5', points: 500, question: 'Qu\'est-ce qu\'un "hat trick" au hockey?', answer: 'Quand un joueur marque 3 buts dans un même match', },
    ],
  },
  {
    title: 'Science',
    questions: [
      { id: 'sc1', points: 100, question: 'Quel est le symbole chimique de l\'or?', answer: 'Au', },
      { id: 'sc2', points: 200, question: 'Combien de planètes y a-t-il dans notre système solaire?', answer: '8', },
      { id: 'sc3', points: 300, question: 'Quelle est la vitesse de la lumière?', answer: 'Environ 300 000 km/s', },
      { id: 'sc4', points: 400, question: 'Qui a développé la théorie de la relativité?', answer: 'Albert Einstein', },
      { id: 'sc5', points: 500, question: 'Qu\'est-ce que la mitose?', answer: 'Le processus de division cellulaire', media: { type: 'image', url: 'https://picsum.photos/seed/mitosis/800/400' } },
    ],
  },
  {
    title: 'Histoire & Géo',
    questions: [
      { id: 'hg1', points: 100, question: 'Sur quel continent se trouve l\'Égypte?', answer: 'Afrique', },
      { id: 'hg2', points: 200, question: 'En quelle année la Révolution française a-t-elle commencé?', answer: '1789', },
      { id: 'hg3', points: 300, question: 'Quelle est la plus longue chaîne de montagnes du monde?', answer: 'Les Andes', },
      { id: 'hg4', points: 400, question: 'Qui était le premier homme à marcher sur la Lune?', answer: 'Neil Armstrong', media: { type: 'image', url: 'https://picsum.photos/seed/moon/800/400' } },
      { id: 'hg5', points: 500, question: 'Quelle civilisation a construit le Machu Picchu?', answer: 'Les Incas', },
    ],
  },
  {
    title: 'Halloween',
    questions: [
      { id: 'h1', points: 100, question: 'Quelle est la tradition principale d\'Halloween pour les enfants?', answer: 'La collecte de bonbons (trick-or-treating)', },
      { id: 'h2', points: 200, question: 'De quel légume les "Jack-o\'-lanterns" sont-elles traditionnellement faites?', answer: 'La citrouille', },
      { id: 'h3', points: 300, question: 'Quel monstre est une création du Dr. Victor Frankenstein?', answer: 'Le monstre de Frankenstein (pas Frankenstein lui-même)', media: { type: 'image', url: 'https://picsum.photos/seed/frankenstein/800/400' } },
      { id: 'h4', points: 400, question: 'D\'où vient la fête d\'Halloween à l\'origine?', answer: 'Du festival celtique de Samhain', },
      { id: 'h5', points: 500, question: 'Comment appelle-t-on la peur d\'Halloween?', answer: 'La Samhainophobie', },
    ],
  },
];