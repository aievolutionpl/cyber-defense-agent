import { spawn } from "node:child_process";
import { startMiniUi } from "./ui.mjs";
const args=process.argv.slice(2);
if(args.some(x=>!["--en","--pl","--no-browser"].includes(x)))throw Error("Unsupported launcher argument");
const lang=args.includes("--en")?"en":"pl";
const ui=await startMiniUi({port:0,lang,openBrowser:false});
const url=ui.url+"command-center?lang="+lang;
console.log("Cyber Defense Agent\n"+url+"\nKeep this window open. Ctrl+C stops the local server.");
if(!args.includes("--no-browser")){
 const commands={win32:["cmd.exe",["/d","/c","start","",url]],darwin:["open",[url]],linux:["xdg-open",[url]]};
 const command=commands[process.platform];
 if(command){const child=spawn(command[0],command[1],{stdio:"ignore",detached:true,windowsHide:true});child.on("error",()=>console.log("Open the address above manually."));child.unref();}
}
const stop=()=>ui.server.close(()=>process.exit(0));
process.once("SIGINT",stop);process.once("SIGTERM",stop);
