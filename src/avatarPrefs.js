const STORAGE_KEY = 'teams_2027_avatar_v2';

export const AVATAR_STYLES = [
  { id: 'person', label: 'Business' },
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'classic', label: 'Robot' },
];

// Modern Microsoft Teams / Fluent enterprise palette
export const OUTFIT_COLORS = [
  { id: 'indigo', label: 'Teams Indigo', hex: '#5b5fc7', emissive: '#1e1f54', accent: '#75e0ff' },
  { id: 'slate', label: 'Slate Charcoal', hex: '#272c40', emissive: '#10131e', accent: '#7f85f5' },
  { id: 'arctic', label: 'Arctic Silver', hex: '#dce3f5', emissive: '#2c3652', accent: '#5b5fc7' },
  { id: 'cyan', label: 'Cloud Teal', hex: '#147a94', emissive: '#062c38', accent: '#a8efff' },
  { id: 'violet', label: 'Fluent Violet', hex: '#6f42b8', emissive: '#241046', accent: '#b7c0ff' },
  { id: 'navy', label: 'Midnight Navy', hex: '#182b57', emissive: '#071026', accent: '#4cc2ff' },
];

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Fair', hex: '#f6dfcb' },
  { id: 'warm', label: 'Light Warm', hex: '#e8c29e' },
  { id: 'honey', label: 'Medium', hex: '#c99368' },
  { id: 'bronze', label: 'Bronze', hex: '#9c6842' },
  { id: 'espresso', label: 'Deep', hex: '#633d28' },
];

export const ACCESSORIES = [
  { id: 'headset', label: 'Teams Headset' },
  { id: 'halo', label: 'Cyan Halo' },
  { id: 'none', label: 'None' },
];

export const DEFAULT_AVATAR_PREFS = {
  style: 'person',
  outfit: 'indigo',
  skin: 'honey',
  accessory: 'headset',
  photoDataUrl: '',
};

export function getOutfitOption(id) {
  return OUTFIT_COLORS.find((o) => o.id === id) || OUTFIT_COLORS[0];
}

export function getSkinOption(id) {
  return SKIN_TONES.find((s) => s.id === id) || SKIN_TONES[1];
}

export function loadAvatarPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AVATAR_PREFS };
    const parsed = JSON.parse(raw);
    return {
      style: AVATAR_STYLES.some((s) => s.id === parsed.style) ? parsed.style : DEFAULT_AVATAR_PREFS.style,
      outfit: OUTFIT_COLORS.some((o) => o.id === parsed.outfit) ? parsed.outfit : DEFAULT_AVATAR_PREFS.outfit,
      skin: SKIN_TONES.some((s) => s.id === parsed.skin) ? parsed.skin : DEFAULT_AVATAR_PREFS.skin,
      accessory: ACCESSORIES.some((a) => a.id === parsed.accessory) ? parsed.accessory : DEFAULT_AVATAR_PREFS.accessory,
      photoDataUrl:
        typeof parsed.photoDataUrl === 'string' && parsed.photoDataUrl.startsWith('data:image/')
          ? parsed.photoDataUrl
          : '',
    };
  } catch {
    return { ...DEFAULT_AVATAR_PREFS };
  }
}

export function saveAvatarPrefs(prefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage restrictions
  }
}

export function processAvatarPhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) * 0.5;
        const sy = Math.max(0, (img.height - minSide) * 0.25);

        ctx.fillStyle = '#0f1224';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
