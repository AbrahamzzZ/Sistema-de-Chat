import { USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH, MESSAGE_MAX_LENGTH } from './limits.js';

const USERNAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u;
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/g;

/**
 * @returns {{ ok: true, value: string } | { ok: false, error: string }}
 */
export function validateUsername(raw) {
    if (typeof raw !== 'string') {
        return { ok: false, error: 'Nombre de usuario no válido' };
    }

    const value = raw.normalize('NFC').replace(CONTROL_CHARS, '').trim().replace(/\s+/g, ' ');

    if (!value) {
        return { ok: false, error: 'El nombre de usuario no puede estar vacío' };
    }
    if (value.length < USERNAME_MIN_LENGTH) {
        return { ok: false, error: `El nombre debe tener al menos ${USERNAME_MIN_LENGTH} caracteres` };
    }
    if (value.length > USERNAME_MAX_LENGTH) {
        return { ok: false, error: `El nombre es muy largo (máximo ${USERNAME_MAX_LENGTH} caracteres)` };
    }
    if (!USERNAME_PATTERN.test(value)) {
        return { ok: false, error: 'El nombre solo puede tener letras, números, espacios y . _ -' };
    }
    return { ok: true, value };
}

/**
 * Un mensaje vacío devuelve ok: false sin error (simplemente se ignora).
 * @returns {{ ok: true, value: string } | { ok: false, error?: string }}
 */
export function validateMessage(raw) {
    if (typeof raw !== 'string') {
        return { ok: false, error: 'Mensaje no válido' };
    }

    const value = raw.normalize('NFC').replace(CONTROL_CHARS, ' ').trim();

    if (!value) {
        return { ok: false };
    }
    if (value.length > MESSAGE_MAX_LENGTH) {
        return { ok: false, error: `El mensaje supera el máximo de ${MESSAGE_MAX_LENGTH} caracteres` };
    }
    return { ok: true, value };
}
