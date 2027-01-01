export type Claim = {
  error?:string; done?:boolean; tier?:string; days?:number|null; expires?:string|null;
  restricted?:boolean; keptCode?:boolean; accessCode?:string; repeat?:boolean; existing?:boolean;
};

export async function request<T>(action:string, fields:object = {}):Promise<T> {
  const response = await fetch("/prompts/api/membership-vouchers", {
    method:"POST", cache:"no-store", credentials:"same-origin",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...fields, action}),
  });
  if (!response.ok) throw new Error("Membership service unavailable.");
  return response.json();
}

export function manualLink(code:string, details?:{name:string;email:string;custom:string}) {
  return request<Claim>(details ? "activate" : "preview", {code,...details});
}

export function claim(email:string,code:string,custom:string,confirm:boolean,name="") {
  return request<Claim>("claim",{email,code,custom,confirm,name});
}

export function checkout(email:string,plan:string) {
  return request<{url?:string;error?:string}>("checkout",{email,plan});
}

// OAuth runs through the existing Member gateway. Its allowlisted callback
// passes through the legacy redirect, retaining the plan or order.
export function loginUrl(query:string) {
  return "/prompts/member-login?auto=1&returnTo="+encodeURIComponent("/prompts/redeem"+query);
}
