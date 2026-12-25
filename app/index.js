// App entry. The background agent task is registered before the app itself, so Android can run
// "Hey Awaaz" commands even when Awaaz has no screen open (v0.2.1).
import './src/background/register';
import 'expo-router/entry';
