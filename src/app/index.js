// src/app/index.js
// Başlangıç adresi ("/"): kullanıcı giriş yaptıysa sekmelere, yapmadıysa karşılama ekranına yönlendirir.
import { Redirect } from 'expo-router';
import { useAccount } from '../../components/AccountProvider';
export default function Index() { const { user } = useAccount(); return <Redirect href={user ? '/(tabs)' : '/welcome'} />; }
