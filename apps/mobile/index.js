import './src/utils/startup';
// Fails a release build at startup when the API URL is not https.
import './src/config/env';
import { registerRootComponent } from 'expo';
import App from './App';
registerRootComponent(App);
