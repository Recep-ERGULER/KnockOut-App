import { Redirect } from 'expo-router';
import { useAccount } from '../../components/AccountProvider';
export default function Index() { const { user } = useAccount(); return <Redirect href={user ? '/(tabs)' : '/welcome'} />; }
