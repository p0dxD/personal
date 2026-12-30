export async function preparePhoto(file:File){
      if (!["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error();
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.fillStyle = "#fff8eb";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/jpeg", .84);
        if (data.length > 800000 || !data.startsWith("data:image/jpeg;base64,")) throw Error();
        return data;
      } finally { image.close(); }
}
