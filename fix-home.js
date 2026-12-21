import fs from 'fs';
const path = 'components/HomeScreen.tsx';
let content = fs.readFileSync(path, 'utf8');
const button = `                     <button onClick={() => setOpenApp('snapchat')} className="w-full group glass-card rounded-[2rem] p-6 flex items-center gap-6 hover:bg-white/[0.04] transition-all hover:scale-[1.02] border border-white/5 hover:border-white/10 hover:shadow-xl"><div className="w-14 h-14 rounded-2xl bg-[#FFFC00] flex items-center justify-center shadow-lg text-black overflow-hidden relative group-hover:scale-110 transition-transform"><Icons.Ghost size={24} /></div><div className="text-left"><h3 className="text-lg font-black text-white/90 group-hover:text-white transition-colors">Snapchat</h3><p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mt-1">Creator Section</p></div></button>`;
content = content.replace('Snapchat & Socials\n                  </h3>\n                  <div className="space-y-4">', `Snapchat & Socials\n                  </h3>\n                  <div className="space-y-4">\n${button}`);
fs.writeFileSync(path, content);
