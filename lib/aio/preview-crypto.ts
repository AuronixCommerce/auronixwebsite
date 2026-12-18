import {createPublicKey} from 'node:crypto';
/** Only the public encryption key leaves the server; runtime credentials stay private. */
export function previewEncryptionPublicKey():string|undefined{
 try{const key=process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g,'\n');if(!key)return;return createPublicKey(key).export({format:'pem',type:'spki'}).toString();}catch{return;}
}
