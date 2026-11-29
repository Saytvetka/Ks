// Адаптеры источников. Сейчас работает только OSM; 2ГИС и Яндекс — заглушки со статусом «скоро».
import { searchOsm } from './osm.js';
import { HttpError } from '../errors.js';

const notYet = (name) => async () => {
  throw new HttpError(400, `${name} пока не подключён (скоро)`);
};

export const ADAPTERS = {
  osm: searchOsm,
  '2gis': notYet('2ГИС'),
  yandex: notYet('Яндекс Карты'),
};
