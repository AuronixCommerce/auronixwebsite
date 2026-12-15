export type InboundStage = 'configuration'|'connect'|'mailbox'|'read'|'process'|'storage';
export type InboundFailure = {code:string;stage:InboundStage;message:string};

/** Only fixed categories and safe explanations leave the mail worker. */
export class InboundEmailError extends Error {
  constructor(public readonly failure:InboundFailure) {
    super(failure.message);
    this.name='InboundEmailError';
  }
}
export function inboundFailure(error:unknown,stage:InboundStage='connect'):InboundFailure {
  if(error instanceof InboundEmailError)return error.failure;
  const e=error && typeof error==='object'?error as Record<string,unknown>:{};
  const code=typeof e.code==='string'?e.code.toUpperCase():'';
  const message=typeof e.message==='string'?e.message.slice(0,2048):'';
  const fail=(code:string,message:string):InboundFailure=>({code,stage,message});
  if(stage==='configuration')return fail('INBOUND_CONFIGURATION_INVALID','Incoming mailbox settings are missing or invalid. Check the selected username, password setting, host and TLS port.');
  if(/index.*(?:not defined|required)|\.indexOn/i.test(message))return fail('INBOUND_DATABASE_INDEX_REQUIRED','Incoming mail reached ticket processing, but the database requires an index. Check the tickets email index.');
  if(stage==='storage')return fail('INBOUND_STORAGE_FAILED','Incoming-mail state could not be saved or loaded. Check the database connection and server permissions.');
  if(stage==='process')return fail('INBOUND_PROCESSING_FAILED','The mailbox connected, but a message could not be processed into a support conversation.');
  if(e.authenticationFailed===true || code==='EAUTH' || /AUTHENTICATIONFAILED|AUTHENTICATION_FAILED/.test(code))return fail('INBOUND_AUTH_REJECTED','The incoming mail server rejected the login. Check the mailbox username and its selected password setting.');
  if(['ENOTFOUND','EAI_AGAIN','EDNS'].includes(code))return fail('INBOUND_DNS_FAILED','The incoming mail server hostname could not be resolved. Check IMAP_HOST.');
  if(e.tlsFailed===true || /CERT|TLS|SSL/.test(code))return fail('INBOUND_TLS_FAILED','The incoming mail server could not establish a verified TLS connection. Check the host and TLS port.');
  if(/TIMEOUT|TIMEDOUT/.test(code) || e.name==='TimeoutError')return fail('INBOUND_CONNECTION_TIMEOUT','The incoming mail server did not respond in time. Check IMAP_HOST, IMAP_PORT and mailbox connectivity.');
  if(/ECONN|ENETUNREACH|EHOSTUNREACH|EPIPE|CLOSED|SOCKET/.test(code))return fail('INBOUND_NETWORK_FAILED','The incoming mail connection was interrupted. Check mailbox connectivity and retry.');
  if(stage==='mailbox' || e.mailboxMissing===true)return fail('INBOUND_INBOX_UNAVAILABLE','The mailbox connected, but its INBOX could not be opened.');
  if(stage==='read')return fail('INBOUND_READ_FAILED','The mailbox connected, but an incoming message could not be read.');
  return fail('INBOUND_CONNECTION_FAILED','The incoming mailbox connection failed. Run the incoming connection check and review the reported category.');
}
