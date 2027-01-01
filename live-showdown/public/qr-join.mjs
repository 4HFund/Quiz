import qrcode from "./qrcode.mjs";
export function roomQr(origin,room){
  if(!/^[A-Z2-9]{6}$/.test(room))throw Error("Invalid room code");
  const destination=new URL("/",origin);destination.searchParams.set("room",room);
  const qr=qrcode(0,"M");qr.addData(destination.href);qr.make();
  return {url:destination.href,image:qr.createDataURL(8,32)};
}
