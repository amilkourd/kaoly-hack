import { describe, expect, it } from 'vitest';
import {
  parseFrenchNumber, parseFrDate, parseLyonDuration, normalizeSiret, normalizePhone,
  normalizeLyonType, normalizeLyonCanal, snake, agenceToSite, trancheMidpoint, familleEquipement, specialiteFromPoste,
} from './normalize';

describe('Paris (Sellsy / Sage)', () => {
  it('montants et dates ISO', () => {
    expect(parseFrenchNumber('1140.0')).toBe(1140);
    expect(parseFrDate('2024-12-02 08:20')).toBe('2024-12-02 08:20');
    expect(parseFrDate('2024-12-02')).toBe('2024-12-02');
    expect(agenceToSite('Gennevilliers')).toBe('paris');
  });
});

describe('Lyon (EBP, bons papier ressaisis)', () => {
  it('décimales françaises avec espaces', () => {
    expect(parseFrenchNumber('1 140,00')).toBe(1140);
    expect(parseFrenchNumber('10 000,00')).toBe(10000);
    expect(parseFrenchNumber('2,41')).toBe(2.41);
    expect(parseFrenchNumber('')).toBeNull();
  });
  it('dates mélangées jj/mm/aa et jj/mm/aaaa', () => {
    expect(parseFrDate('02/12/24')).toBe('2024-12-02');
    expect(parseFrDate('02/12/2024')).toBe('2024-12-02');
    expect(parseFrDate('01/12/2024 08:43')).toBe('2024-12-01 08:43');
    expect(parseFrDate('')).toBeNull();
  });
  it('durées 1h16 / 0h34 / 58', () => {
    expect(parseLyonDuration('1h16')).toBe(76);
    expect(parseLyonDuration('0h34')).toBe(34);
    expect(parseLyonDuration('58')).toBe(58);
    expect(parseLyonDuration('2h')).toBe(120);
  });
  it('vocabulaire Lyon → Paris', () => {
    expect(normalizeLyonType('RETOUR')).toBe('revisite');
    expect(normalizeLyonType('CTRL FLUIDE')).toBe('controle_etancheite');
    expect(normalizeLyonCanal('WhatsApp')).toBe('whatsapp');
    expect(normalizeLyonCanal('')).toBeNull();
    expect(snake('CLIENT ABSENT')).toBe('client_absent');
    expect(snake('piece a commander')).toBe('piece_a_commander');
    expect(agenceToSite('Vénissieux')).toBe('lyon');
  });
});

describe('cas tordus', () => {
  it('SIRET avec espaces, téléphones internationaux', () => {
    expect(normalizeSiret('527 470 735 09369')).toBe('52747073509369');
    expect(normalizeSiret('  ')).toBeNull();
    expect(normalizePhone('+33 6 39 98 24 95')).toBe('0639982495');
    expect(normalizePhone('0033639982495')).toBe('0639982495');
    expect(normalizePhone('06.39.98.24.95')).toBe('0639982495');
  });
  it('tranches de coût, familles, spécialités', () => {
    expect(trancheMidpoint('48-55 k€')).toBe(51500);
    expect(trancheMidpoint('> 120 k€')).toBe(120000);
    expect(familleEquipement('Four mixte')).toBe('cuisine');
    expect(familleEquipement('Chambre froide négative')).toBe('froid');
    expect(specialiteFromPoste('Technicien cuisine professionnelle')).toBe('cuisine');
    expect(specialiteFromPoste('Comptable')).toBeNull();
  });
});
