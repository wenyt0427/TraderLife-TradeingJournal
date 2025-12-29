
import { Trade, UserSettings } from '../types';

// 請填入您的 Google Cloud 憑證
const CLIENT_ID = '997802810278-a4g0g37e7jhlpf8l24bq2lmrj3h6un9d.apps.googleusercontent.com';
const API_KEY = 'AIzaSyB0YEyrsWCDJtOzgG5qe5djpxdwlySLp54';
const DISCOVERY_DOCS = ["https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"];
const SCOPES = 'https://www.googleapis.com/auth/drive.appdata';

let tokenClient: any;
let gapiInited = false;
let gsisInited = false;

export const initGoogleDriveApi = (): Promise<void> => {
  return new Promise((resolve) => {
    const checkInit = () => {
      if (gapiInited && gsisInited) resolve();
    };

    // Initialize GAPI
    (window as any).gapi.load('client', async () => {
      await (window as any).gapi.client.init({
        apiKey: API_KEY,
        discoveryDocs: DISCOVERY_DOCS,
      });
      gapiInited = true;
      checkInit();
    });

    // Initialize GIS (Google Identity Services)
    tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: '', // defined at request time
    });
    gsisInited = true;
    checkInit();
  });
};

const getAccessToken = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    tokenClient.callback = (resp: any) => {
      if (resp.error !== undefined) reject(resp);
      resolve(resp.access_token);
    };

    if ((window as any).gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
};

export const syncTradesToDrive = async (trades: Trade[], settings: UserSettings): Promise<string> => {
  await getAccessToken();
  
  const fileName = 'traderlife_backup.json';
  const fileContent = JSON.stringify({ trades, settings, updatedAt: new Date().toISOString() });
  
  // 1. Search for existing file in appDataFolder
  const response = await (window as any).gapi.client.drive.files.list({
    q: `name = '${fileName}' and parents in 'appDataFolder'`,
    spaces: 'appDataFolder',
    fields: 'files(id)',
  });
  
  const files = response.result.files;
  const fileId = files && files.length > 0 ? files[0].id : null;

  const boundary = '-------314159265358979323846';
  const delimiter = "\r\n--" + boundary + "\r\n";
  const close_delim = "\r\n--" + boundary + "--";

  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    parents: fileId ? undefined : ['appDataFolder']
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    close_delim;

  if (fileId) {
    // Update existing
    await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + (window as any).gapi.client.getToken().access_token,
        'Content-Type': 'multipart/related; boundary=' + boundary
      },
      body: multipartRequestBody
    });
  } else {
    // Create new
    await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + (window as any).gapi.client.getToken().access_token,
        'Content-Type': 'multipart/related; boundary=' + boundary
      },
      body: multipartRequestBody
    });
  }
  
  return new Date().toISOString();
};

export const fetchBackupFromDrive = async (): Promise<{ trades: Trade[], settings: UserSettings } | null> => {
  await getAccessToken();
  
  const response = await (window as any).gapi.client.drive.files.list({
    q: "name = 'traderlife_backup.json' and parents in 'appDataFolder'",
    spaces: 'appDataFolder',
    fields: 'files(id, name)',
  });
  
  const files = response.result.files;
  if (!files || files.length === 0) return null;
  
  const fileId = files[0].id;
  const fileResponse = await (window as any).gapi.client.drive.files.get({
    fileId: fileId,
    alt: 'media',
  });
  
  return fileResponse.result;
};
