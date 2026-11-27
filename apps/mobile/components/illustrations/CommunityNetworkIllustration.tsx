import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme/tokens';
export default function CommunityNetworkIllustration({
  width = 300,
  height = 150,
}: {
  width?: number;
  height?: number;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 150">
      <Path
        d="M28 112 84 55 146 98 206 43 271 98M84 55l15 75m47-32 69 36m-9-93 12 93"
        stroke={colors.mint}
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <Circle cx="28" cy="112" r="18" fill="#DCFCE7" />
      <Circle cx="84" cy="55" r="22" fill="#FEF3C7" />
      <Circle cx="146" cy="98" r="21" fill="#D1FAE5" />
      <Circle cx="206" cy="43" r="23" fill="#FFEDD5" />
      <Circle cx="271" cy="98" r="19" fill="#E0F2FE" />
      <Path
        d="M22 116q6-14 12 0m-18 5h24M76 60q8-16 16 0m-20 6h24m42 38q8-16 16 0m-20 7h24m44-62q8-16 16 0m-20 7h24m42 44q7-14 14 0m-18 6h22"
        stroke={colors.emerald}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Circle cx="84" cy="55" r="4" fill={colors.gold} />
      <Circle cx="206" cy="43" r="4" fill={colors.gold} />
      <Rect
        x="122"
        y="8"
        width="60"
        height="22"
        rx="11"
        fill={colors.emerald}
      />
      <Circle cx="136" cy="19" r="4" fill={colors.mint} />
      <Path
        d="M146 19h25"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Svg>
  );
}
