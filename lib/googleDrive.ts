import { Trade, UserSettings, Strategy } from '../types';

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

/**
 * 獲取存取權杖
 * @param onProgress 進度回報
 * @param interactive 是否允許開啟彈窗 (自動同步應設為 false)
 */
const getAccessToken = (onProgress?: (msg: string) => void, interactive: boolean = true): Promise<string> => {
  return new Promise((resolve, reject) => {
    const gToken = (window as any).gapi.client.getToken();
    
    // 如果已有 Token 且未過期，直接回傳
    if (gToken && gToken.access_token) {
      resolve(gToken.access_token);
      return;
    }

    // 如果是自動同步且沒有 Token，直接拒絕，避免彈窗騷擾
    if (!interactive) {
      reject(new Error("No existing token for background sync"));
      return;
    }

    onProgress?.("等待 Google 授權中...");
    
    tokenClient.callback = (resp: any) => {
      if (resp.error !== undefined) {
        console.error("GIS Error:", resp.error);
        reject(resp);
        return;
      }
      resolve(resp.access_token);
    };

    // 開啟授權彈窗
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
};

export const authorizeDrive = async (): Promise<string> => {
  return getAccessToken(undefined, true);
};

export const syncTradesToDrive = async (
  trades: Trade[], 
  settings: UserSettings,
  strategies: Strategy[],
  onProgress: (percentage: number, message: string) => void,
  interactive: boolean = true
): Promise<{ updatedAt: string, size: string, limit: string, tradeCount: number }> => {
  try {
    onProgress(10, "啟動 Google 同步服務...");
    await getAccessToken((msg) => onProgress(20, msg), interactive);
    
    onProgress(40, "正在讀取雲端金庫狀態...");
    const fileName = 'traderlife_backup.json';
    const fileContent = JSON.stringify({ trades, settings, strategies, updatedAt: new Date().toISOString() });
    
    // 1. Search for existing file in appDataFolder
    const response = await (window as any).gapi.client.drive.files.list({
      q: `name = '${fileName}' and parents in 'appDataFolder'`,
      spaces: 'appDataFolder',
      fields: 'files(id, size)',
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
    let uploadResponse;
    if (fileId) {
      // Update existing
      uploadResponse = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id,size`, {
        method: 'PATCH',
        headers: {
          'Authorization': 'Bearer ' + (window as any).gapi.client.getToken().access_token,
          'Content-Type': 'multipart/related; boundary=' + boundary
        },
        body: multipartRequestBody
      });
    } else {
      // Create new
      uploadResponse = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,size', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + (window as any).gapi.client.getToken().access_token,
          'Content-Type': 'multipart/related; boundary=' + boundary
        },
        body: multipartRequestBody
      });
    }
    
    const uploadData = await uploadResponse.json();

    // Fetch storage quota
    onProgress(95, "獲取存儲配額...");
    const aboutResponse = await (window as any).gapi.client.drive.about.get({
      fields: 'storageQuota'
    });
    const quota = aboutResponse.result.storageQuota;
    // Calculate remaining (limit - usage)
    const remaining = (parseInt(quota.limit) - parseInt(quota.usage)).toString();

    onProgress(100, "同步完成！");
    return { 
      updatedAt: new Date().toISOString(), 
      size: uploadData.size || '0',
      limit: remaining,
      tradeCount: trades.length
    };
  } catch (e) {
    if (e instanceof Error && e.message === "No existing token for background sync") {
      throw e; 
    }
    throw e;
  }
};

export const fetchBackupFromDrive = async (
  onProgress: (percentage: number, message: string) => void,
  interactive: boolean = true
): Promise<{ data: { trades: Trade[], settings: UserSettings, strategies: Strategy[] }, size: string, modifiedTime: string, limit: string } | null> => {
  onProgress(20, "連線至 Google Drive...");
  await getAccessToken((msg) => onProgress(30, msg), interactive);
  
  onProgress(50, "正在檢索備份檔案...");
  const response = await (window as any).gapi.client.drive.files.list({
    q: "name = 'traderlife_backup.json' and parents in 'appDataFolder'",
    spaces: 'appDataFolder',
    fields: 'files(id, name, size, modifiedTime)',
  });
  
  const files = response.result.files;
  if (!files || files.length === 0) {
    onProgress(100, "查圍備份檔案");
    return null;
  }
  
  const fileId = files[0].id;
  const size = files[0].size;
  const modifiedTime = files[0].modifiedTime;

  onProgress(80, "正在下載雲端數據...");
  const fileResponse = await (window as any).gapi.client.drive.files.get({
    fileId: fileId,
    alt: 'media',
  });

  // Fetch storage quota
  onProgress(95, "獲取存儲配額...");
  const aboutResponse = await (window as any).gapi.client.drive.about.get({
    fields: 'storageQuota'
  });
  const quota = aboutResponse.result.storageQuota;
  const remaining = (parseInt(quota.limit) - parseInt(quota.usage)).toString();
  
  onProgress(100, "數據讀取完成！");
  return { data: fileResponse.result, size, modifiedTime, limit: remaining };
};