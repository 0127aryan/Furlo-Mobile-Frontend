export function packProfilePicUrl(pack: {
  logo_image_url?: string | null;
  cover_image_url?: string | null;
}): string | null {
  const logo = pack.logo_image_url?.trim() || '';
  const cover = pack.cover_image_url?.trim() || '';
  if (!logo) return null;
  if (cover && logo === cover) return null;
  return logo;
}

export function packInitial(name?: string | null): string {
  const raw = (name || '').trim();
  const letter = raw.replace(/[^\p{L}\p{N}]+/gu, '').charAt(0);
  return (letter || raw.charAt(0) || '').toUpperCase();
}

export function canEditPack(options: {
  canEdit?: boolean | null;
  isAdmin?: boolean;
  activePetId?: string | null;
  createdByPetId?: string | null;
}): boolean {
  if (options.canEdit === true) return true;
  if (options.isAdmin) return true;
  return Boolean(options.activePetId && options.createdByPetId && options.activePetId === options.createdByPetId);
}
