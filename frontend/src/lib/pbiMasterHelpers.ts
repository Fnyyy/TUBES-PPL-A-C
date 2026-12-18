import { CategoryItem, CategoryPayload } from "@/lib/categoriesApi";
import { SeverityLevelItem, SeverityLevelPayload } from "@/lib/severityLevelsApi";
import {
  EmergencyContactItem,
  EmergencyContactPayload,
} from "@/lib/emergencyContactsApi";

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function normalizePhoneNumber(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, "").trim();
  if (cleaned.startsWith("00")) {
    return `+${cleaned.slice(2)}`;
  }
  return cleaned;
}

export function formatTelHref(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  return `tel:${normalized}`;
}

export function isValidEmergencyPhone(phone: string): boolean {
  const digitsOnly = phone.replace(/\D/g, "");
  return digitsOnly.length >= 3 && digitsOnly.length <= 16;
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function validateCategoryPayload(payload: CategoryPayload): ValidationResult {
  const errors: Record<string, string> = {};
  const name = payload.name.trim();
  const description = (payload.description ?? "").trim();

  if (!name) {
    errors.name = "Nama kategori wajib diisi.";
  } else if (name.length < 3) {
    errors.name = "Nama kategori minimal 3 karakter.";
  } else if (name.length > 100) {
    errors.name = "Nama kategori maksimal 100 karakter.";
  }

  if (description.length > 300) {
    errors.description = "Deskripsi maksimal 300 karakter.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSeverityPayload(
  payload: SeverityLevelPayload
): ValidationResult {
  const errors: Record<string, string> = {};
  const name = payload.name.trim();
  const order = Number(payload.level_order);
  const description = (payload.description ?? "").trim();

  if (!name) {
    errors.name = "Nama tingkat keparahan wajib diisi.";
  } else if (name.length < 2) {
    errors.name = "Nama tingkat keparahan minimal 2 karakter.";
  }

  if (!Number.isFinite(order) || order < 1 || order > 100) {
    errors.level_order = "Urutan prioritas harus berupa angka antara 1 sampai 100.";
  }

  if (payload.badge_color && !/^#[0-9a-fA-F]{6}$/.test(payload.badge_color)) {
    errors.badge_color = "Format warna badge harus hex 6 digit (contoh: #ef4444).";
  }

  if (description.length > 300) {
    errors.description = "Deskripsi maksimal 300 karakter.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateEmergencyContactPayload(
  payload: EmergencyContactPayload
): ValidationResult {
  const errors: Record<string, string> = {};
  const name = payload.name.trim();
  const phone = payload.phone_number.trim();
  const hours = (payload.operating_hours ?? "").trim();

  if (!name) {
    errors.name = "Nama layanan darurat wajib diisi.";
  } else if (name.length < 2) {
    errors.name = "Nama layanan minimal 2 karakter.";
  }

  if (!phone) {
    errors.phone_number = "Nomor kontak darurat wajib diisi.";
  } else if (!isValidEmergencyPhone(phone)) {
    errors.phone_number = "Nomor kontak harus terdiri dari 3 sampai 16 digit.";
  }

  if (hours.length > 120) {
    errors.operating_hours = "Jam operasional maksimal 120 karakter.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sortCategoriesByName(items: CategoryItem[]): CategoryItem[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export function sortSeverityLevelsByOrder(
  items: SeverityLevelItem[]
): SeverityLevelItem[] {
  return [...items].sort((a, b) => {
    if (a.level_order !== b.level_order) {
      return a.level_order - b.level_order;
    }
    return a.name.localeCompare(b.name, "id");
  });
}

export function sortEmergencyContactsByStatusAndName(
  items: EmergencyContactItem[]
): EmergencyContactItem[] {
  return [...items].sort((a, b) => {
    if (a.is_active !== b.is_active) {
      return a.is_active ? -1 : 1;
    }
    return a.name.localeCompare(b.name, "id");
  });
}

export function summarizeMasterData(
  categories: CategoryItem[],
  levels: SeverityLevelItem[],
  contacts: EmergencyContactItem[]
) {
  const activeCategories = categories.filter((c) => c.is_active).length;
  const activeLevels = levels.filter((l) => l.is_active).length;
  const activeContacts = contacts.filter((c) => c.is_active).length;

  return {
    totalCategories: categories.length,
    activeCategories,
    inactiveCategories: categories.length - activeCategories,
    totalLevels: levels.length,
    activeLevels,
    inactiveLevels: levels.length - activeLevels,
    totalContacts: contacts.length,
    activeContacts,
    inactiveContacts: contacts.length - activeContacts,
    totalAll: categories.length + levels.length + contacts.length,
  };
}