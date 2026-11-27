import { authClient } from '../lib/auth';
import Radar from '../components/Radar';
export default function Home() {
  const { data } = authClient.useSession();
  return (
    <Radar
      user={data?.user ?? { name: 'Guest', image: null }}
      onSignOut={async () => {
        await authClient.signOut();
      }}
    />
  );
}
