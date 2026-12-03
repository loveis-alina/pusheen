export interface MemorySpread {
  id: string;
  title: string;
  dateBadge: string;
  text: string;
  photos: {
    src: string;
    alt: string;
    caption?: string;
    tilt?: number;
  }[];
  cornerSticker: {
    src: string;
    alt: string;
    position: 'bottom-right' | 'top-right' | 'bottom-left';
  };
  accentSticker?: {
    src: string;
    alt: string;
  };
}

export const ALBUM_SPREADS: MemorySpread[] = [
  {
    id: 'beginning',
    title: 'День нашего начала',
    dateBadge: '04.09.2026',
    text: '04.09.2026 — день который никогда не забудем, абсолютно чужие люди по крови, но близки душой, стали на шаг ближе к другу к другу.\n\nВ этот день Егорик собрал всё своё мужество и смог :3',
    photos: [],
    cornerSticker: {
      src: './stickers/pusheen_letter.png',
      alt: 'Пушин с любовным письмом',
      position: 'bottom-right',
    },
    accentSticker: {
      src: './stickers/pusheen_iloveyou.png',
      alt: 'Пушины в кружевном сердечке',
    },
  },
  {
    id: 'first-snow',
    title: 'Наш первый снег',
    dateBadge: 'Теплая зима',
    text: 'Наш первый снег, зима не пришла, но знаем что она будет особенно теплой :3',
    photos: [
      {
        src: './photos/snow.jpg',
        alt: 'Егор + Алина на первом снегу',
        caption: 'Егор + Алина ♥',
        tilt: -1.8,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_cozy.png',
      alt: 'Уютный Пушин в пледе с какао',
      position: 'bottom-right',
    },
  },
  {
    id: 'night-parks',
    title: 'Ночные прогулки',
    dateBadge: 'Парки и качели',
    text: 'Наши ночные прогулки по паркам :)',
    photos: [
      {
        src: './photos/park_swing.jpg',
        alt: 'Ночная прогулка на качелях в парке',
        caption: 'Самое сердечко на качелях',
        tilt: 1.5,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_heart.png',
      alt: 'Счастливый Пушин с сердечком',
      position: 'bottom-right',
    },
  },
  {
    id: 'first-photo',
    title: 'Наша любимая совместная фотография',
    dateBadge: 'Сладкая парочка',
    text: 'Сладусик и Кисуля, замечательный момент :3',
    photos: [
      {
        src: './photos/first_photo.jpg',
        alt: 'Наша любимая совместная фотография',
        caption: 'Любимая фотография',
        tilt: -1.4,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_blush.png',
      alt: 'Смущённый счастливый Пушин',
      position: 'bottom-right',
    },
  },
  {
    id: 'night-rides',
    title: 'Ночной город',
    dateBadge: 'Покатушки',
    text: 'Наши одни из первых покатушек по ночному городу :3',
    photos: [
      {
        src: './photos/night_ride.jpg',
        alt: 'Ночная поездка по городу вместе',
        caption: 'Вечерний вайб вдвоём',
        tilt: 1.6,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_tractor.png',
      alt: 'Пушин за рулём красного трактора',
      position: 'bottom-right',
    },
  },
  {
    id: 'birthday',
    title: 'Твоё совершеннолетие',
    dateBadge: 'Первый праздник',
    text: 'Наш первый совместный праздник, а именно твое совершеннолетие 👅\n\nМоя девочка стала на год старше :3',
    photos: [
      {
        src: './photos/birthday_cake.jpg',
        alt: 'Алина с красным праздничным тортом',
        caption: 'С днём рождения, родная!',
        tilt: -1.2,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_iloveyou.png',
      alt: 'Пушины с надписью I love you',
      position: 'bottom-right',
    },
    accentSticker: {
      src: './stickers/pusheen_heart.png',
      alt: 'Пушин с сердечком',
    },
  },
  {
    id: 'cat-ears',
    title: 'Ушки и усы',
    dateBadge: 'Мяу ^_^',
    text: 'Устали от хлопот, и решил отрастить ушки и усы ^_^',
    photos: [
      {
        src: './photos/cat_egor.jpg',
        alt: 'Егор с кошачьими ушками и усами',
        caption: 'Котик Егорик',
        tilt: -2.2,
      },
      {
        src: './photos/cat_alina.jpg',
        alt: 'Алина с розовыми ушками и усами',
        caption: 'Кошечка Алина',
        tilt: 2.0,
      },
    ],
    cornerSticker: {
      src: './stickers/pusheen_blush.png',
      alt: 'Пушин радуется',
      position: 'bottom-right',
    },
    accentSticker: {
      src: './stickers/pusheen_letter.png',
      alt: 'Пушин с конвертиком любви',
    },
  },
];
