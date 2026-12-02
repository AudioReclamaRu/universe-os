"use strict";
function convertArff(raw){
 const lines=raw.split(/\r?\n/),fields=[],rows=[];let data=false;
 const expected=["COMPACTNESS","CIRCULARITY","DISTANCE_CIRCULARITY","RADIUS_RATIO","PR.AXIS_ASPECT_RATIO","MAX.LENGTH_ASPECT_RATIO","SCATTER_RATIO","ELONGATEDNESS","PR.AXIS_RECTANGULARITY","MAX.LENGTH_RECTANGULARITY","SCALED_VARIANCE_MAJOR","SCALED_VARIANCE_MINOR","SCALED_RADIUS_OF_GYRATION","SKEWNESS_ABOUT_MAJOR","SKEWNESS_ABOUT_MINOR","KURTOSIS_ABOUT_MAJOR","KURTOSIS_ABOUT_MINOR","HOLLOWS_RATIO","Class"];
 for(let line of lines){
  line=line.trim();if(!line||line.startsWith("%"))continue;
  if(!data){
   if(/^@relation\s+/i.test(line))continue;
   if(/^@data$/i.test(line)){data=true;continue;}
   const m=line.match(/^@attribute\s+(?:'([^']+)'|"([^"]+)"|(\S+))\s+(.+)$/i);if(!m)throw Error("unexpected ARFF header");
   const name=m[1]??m[2]??m[3];fields.push(name);
   if(name==="Class"){const labs=m[4].replace(/[{}\s]/g,"").split(",").sort().join(",");if(labs!=="bus,opel,saab,van")throw Error("class domain");}
   else if(!/^(real|numeric|integer)$/i.test(m[4]))throw Error("feature type");
  }else{
   const a=line.split(",").map(x=>x.trim());if(a.length!==19||!a.slice(0,18).every(x=>/^-?\d+(?:\.\d+)?$/.test(x))||!["bus","opel","saab","van"].includes(a[18]))throw Error("ARFF record");
   rows.push(a.join(","));
  }
 }
 if(!data||JSON.stringify(fields)!==JSON.stringify(expected)||rows.length!==846)throw Error("ARFF archive schema");
 return ["rownames,"+fields.join(","),...rows.map((r,i)=>(i+1)+","+r)].join("\n")+"\n";
}
module.exports={convertArff};
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8"));const bytes=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==meta.git_blob)throw Error("ARFF source hash mismatch");const csv=convertArff(bytes.toString("utf8"));if(crypto.createHash("sha1").update("blob "+Buffer.byteLength(csv)+"\0").update(csv).digest("hex")!==meta.normalized_csv_git_blob)throw Error("normalized CSV hash mismatch");process.stdout.write(csv);}
