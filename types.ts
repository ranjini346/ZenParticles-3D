export enum ParticleTemplate {
  HEARTS = 'Hearts',
  FLOWERS = 'Flowers',
  SATURN = 'Saturn',
  BUDDHA = 'Buddha',
  FIREWORKS = 'Fireworks',
}

export interface ParticleConfig {
  template: ParticleTemplate;
  color: string;
  particleSize: number;
  particleCount: number;
  showTrails: boolean;
  gravity: number;
}

export interface HandData {
  distance: number; // 0 to 1 (normalized tension)
  isTracking: boolean;
}