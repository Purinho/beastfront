import { FACTIONS } from '@/data/factions';
import type { FactionId } from '@/engine/types';

const PATHS: Record<FactionId, string> = {
  ironburrow: 'M12 2 L21 6 V13 C21 18 16 21 12 22 C8 21 3 18 3 13 V6 Z', // shield
  stormwing: 'M2 14 C6 6 10 6 12 10 C14 6 18 6 22 14 C18 11 14 12 12 17 C10 12 6 11 2 14 Z', // wings
  venomfang: 'M6 3 C6 12 9 17 12 21 C15 17 18 12 18 3 C16 8 14 9 12 9 C10 9 8 8 6 3 Z', // fang
  hollowhive: 'M12 2 L20 7 V17 L12 22 L4 17 V7 Z M12 8 L16 10.5 V14 L12 16.5 L8 14 V10.5 Z', // hex
  suncrest: 'M12 7 A5 5 0 1 0 12.01 7 Z M12 1 V4 M12 20 V23 M1 12 H4 M20 12 H23 M4.2 4.2 L6.3 6.3 M17.7 17.7 L19.8 19.8 M19.8 4.2 L17.7 6.3 M6.3 17.7 L4.2 19.8', // sun
  primordial: 'M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z', // star
};

interface Props {
  faction: FactionId;
  size?: number;
}

export function FactionEmblem({ faction, size = 16 }: Props) {
  const meta = FACTIONS[faction];
  const stroke = faction === 'suncrest';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={meta.name}>
      <path
        d={PATHS[faction]}
        fill={stroke ? 'none' : meta.primaryColor}
        stroke={stroke ? meta.primaryColor : meta.accentColor}
        strokeWidth={stroke ? 2 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fillRule="evenodd"
      />
    </svg>
  );
}
