type DnsValue = {
  externalDNS: string | null;
  internalDNS: string | null;
};

type DnsValueWithIp = {
  externalDNS: string | null;
  internalDNS: string | null;
  ip: string;
};

type MxRecords = {
  externalDNS: string | null;
  internalDNS: string | null;
  mxDomain: string;
  reverseLookup: string | null;
};

export type DnsCheck = {
  externalIp: string;
  localIp: string;
  autoconfig: DnsValue;
  autodiscover: DnsValue;
  autodiscoverSRV: DnsValueWithIp;
  caldavSRV: DnsValue;
  caldavTXT: DnsValue;
  caldavsSRV: DnsValue;
  carddavSRV: DnsValue;
  carddavTXT: DnsValue;
  carddavsSRV: DnsValue;
  dkim: DnsValue;
  dmarc: DnsValue;
  imapSRV: DnsValue;
  imapsSRV: DnsValue;
  mxRecords: MxRecords;
  pop3SRV: DnsValue;
  pop3sSRV: DnsValue;
  submissionSRV: DnsValue;
  txt: DnsValue;
};

type DnsValueKeys<T> = {
  [K in keyof T]: T[K] extends DnsValue ? K : never;
}[keyof T];

export type DnsHealthDnsValueOnly = Pick<DnsCheck, DnsValueKeys<DnsCheck>>;

export type DkimPublicKey = {
  selector: string | null;
  record: string;
};
