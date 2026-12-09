export type CreateParamProperty = 'storagequotalimit' | 'prohibitreceivequota' | 'prohibitsendquota';

export type FullFlatCreateParams = {
  maxUser: string | number;  // Converted to number when sending to backend
  smtp: boolean;
  changePassword: boolean;
  pop3_imap: boolean;
  lang: string;
  chat: boolean;
  keycloak: boolean;
  privChat: boolean;
  privWeb: boolean;
  privVideo: boolean;
  privFiles: boolean;
  privArchive: boolean;
  privEas: boolean;
  privDav: boolean;
  chatUser: boolean;
  chatTeam: boolean;
  storagequotalimit: number;
  prohibitreceivequota: number;
  prohibitsendquota: number;
}

export type FlatCreateParams = Partial<FullFlatCreateParams>;

export type IUserCreateParams = {
  user: Record<string, any> | { properties: Record<CreateParamProperty, number | undefined>}
}

export type ICreateParamsResponse = {
  domain?: {
    maxUser?: number;
    chat?: boolean;
  };
  user: {
    maxUser?: string;  // Converted to number when sending to backend
    smtp?: boolean;
    changePassword?: boolean;
    pop3_imap?: boolean;
    lang?: string;
    chat?: boolean;
    keycloak?: boolean;
    privChat?: boolean;
    privWeb?: boolean;
    privVideo?: boolean;
    privFiles?: boolean;
    privArchive?: boolean;
    privEas?: boolean;
    privDav?: boolean;
    storagequotalimit?: number;
    prohibitreceivequota?: number;
    prohibitsendquota?: number;
    properties?: Record<CreateParamProperty, number | undefined>
  }
};
