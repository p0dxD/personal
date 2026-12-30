"use server";
import sharp from "sharp";
import {requireAdmin} from "@/lib/auth";
import {query} from "@/lib/db";
import {prepareMedia} from "@/lib/media";

export async function library(){
  await requireAdmin();
  await prepareMedia();
  return (await query<{id:string;description:string}>(
    "SELECT id,description FROM post_media ORDER BY added DESC,id")).rows;
}

export async function addPhoto(description:string,data:string){
  await requireAdmin();
  if(typeof description!=="string" || !description.trim() || description.length>180 ||
    typeof data!=="string" || data.length>800000 || !/^data:image\/(webp|jpeg);base64,/.test(data))throw Error();
  const image=sharp(Buffer.from(data.split(",")[1],"base64"),{limitInputPixels:1440*1440});
  if(!["jpeg","webp"].includes((await image.metadata()).format??""))throw Error();
  const bytes=await image.rotate().webp({quality:84}).toBuffer();
  if(bytes.length>590000)throw Error();
  await prepareMedia();
  return (await query<{id:string;description:string}>(
    "INSERT INTO post_media(description,photo) VALUES ($1,$2) RETURNING id,description",
    [description.trim().replace(/\s+/g," "),bytes])).rows[0];
}
