import { COURSES_RESEAUX } from './coursesReseaux.ts';
import { COURSES_PACKET_TRACER } from './coursesPacketTracer.ts';
import { COURSES_WEB } from './coursesWeb.ts';
import { COURSES_MOBILE } from './coursesMobile.ts';
import { Chapter } from '../types/lms.ts';

export const STATIC_CHAPTERS: Chapter[] = [
  ...COURSES_RESEAUX,
  ...COURSES_PACKET_TRACER,
  ...COURSES_WEB,
  ...COURSES_MOBILE,
];

export { SPECIALTIES, LEVELS, HERO_IMAGE, getSpecialtyById, getLevelById } from './curriculumMeta.ts';
export { EXERCISES_BANK } from './exercises.ts';
export { LABS_CATALOG } from './labs.ts';
