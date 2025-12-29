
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

const getAccessToken = (onProgress?: (msg: string) => void): Promise<string> => {
  return new Promise((resolve, reject) => {
    onProgress?.("等待 Google 授權中...");
    
    tokenClient.callback = (resp: any) => {
      if (resp.error !== undefined) {
        console.error("GIS Error:", resp.error);
        reject(resp);
        return;
      }
      resolve(resp.access_token);
    };

    const gToken = (window as any).gapi.client.getToken();
    if (gToken === null) {
      // 若無 Token，開啟彈窗。提示：手機瀏覽器若攔截彈窗，此處會卡死
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
};

export const syncTradesToDrive = async (
  trades: Trade[], 
  settings: UserSettings,
  onProgress: (percentage: number, message: string) => void
): Promise<string> => {
  onProgress(10, "啟動 Google 同步服務...");
  await getAccessToken((msg) => onProgress(20, msg));
  
  onProgress(40, "正在讀取雲端金庫狀態...");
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

  onProgress(60, "封裝加密資料中...");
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

  onProgress(80, "正在上傳至 Google Drive...");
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
  
  onProgress(100, "同步完成！");
  return new Date().toISOString();
};

export const fetchBackupFromDrive = async (
  onProgress: (percentage: number, message: string) => void
): Promise<{ trades: Trade[], settings: UserSettings } | null> => {
  onProgress(20, "連線至 Google Drive...");
  await getAccessToken((msg) => onProgress(30, msg));
  
  onProgress(50, "正在檢索備份檔案...");
  const response = await (window as any).gapi.client.drive.files.list({
    q: "name = 'traderlife_backup.json' and parents in 'appDataFolder'",
    spaces: 'appDataFolder',
    fields: 'files(id, name)',
  });
  
  const files = response.result.files;
  if (!files || files.length === 0) {
    onProgress(100, "查無備份檔案");
    return null;
  }
  
  onProgress(80, "正在下載雲端數據...");
  const fileId = files[0].id;
  const fileResponse = await (window as any).gapi.client.drive.files.get({
    fileId: fileId,
    alt: 'media',
  });
  
  onProgress(100, "數據還原完成！");
  return fileResponse.result;
};
