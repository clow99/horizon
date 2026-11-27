import { ImageResponse } from "next/og";
export const alt = "horizon. — Every launch. Nothing left behind.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"58px 68px",background:"#101b22",color:"#f2f3e9",fontFamily:"sans-serif"}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:30,fontWeight:700}}><span>horizon.</span><span style={{fontSize:15,fontWeight:400,color:"#e9ba77",letterSpacing:2}}>A WORKSPACE WITH PURPOSE</span></div><div style={{display:"flex",flexDirection:"column",fontSize:80,lineHeight:1.07,fontWeight:700,letterSpacing:-4}}><span>Every launch.</span><span style={{color:"#e9ba77"}}>Nothing left behind.</span></div><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"1px solid #33434b",paddingTop:25,fontSize:23}}><span>A clear runway for your next launch.</span><span style={{fontSize:17,color:"#e9ba77"}}>Explore the interactive demo ↗</span></div></div>, size);
}
