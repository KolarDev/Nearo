import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../../theme/tokens';
export default function RadarDiscoveryIllustration({
  width = 280,
  height = 150,
}: {
  width?: number;
  height?: number;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 280 150">
      <Circle
        cx="140"
        cy="78"
        r="58"
        fill="#ECFDF5"
        stroke={colors.mint}
        strokeWidth="2"
      />
      <Circle
        cx="140"
        cy="78"
        r="40"
        fill="none"
        stroke={colors.mint}
        strokeDasharray="4 5"
      />
      <Circle cx="140" cy="78" r="22" fill={colors.emerald} />
      <Path
        d="M140 89s-15-14-15-23a15 15 0 1 1 30 0c0 9-15 23-15 23z"
        fill="white"
      />
      <Circle cx="140" cy="66" r="5" fill={colors.coral} />
      <Circle cx="45" cy="46" r="9" fill={colors.gold} />
      <Circle cx="228" cy="43" r="8" fill={colors.coral} />
      <Circle cx="224" cy="118" r="10" fill={colors.mint} />
      <Path
        d="m52 51 36 16m108-18-35 19m45 43-42-20"
        stroke={colors.emerald}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}
