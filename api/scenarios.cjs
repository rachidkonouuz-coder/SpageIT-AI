const {scoreTransaction}=require("./analysis.cjs");
const presets={
 everyday:{label:"Everyday purchase",merchant:"Demo Grocery",channel:"Card payment",amount:95,baseline:115,balanceBefore:5400,attempts:1,hour:14,newRecipient:false,newDevice:false,account:"ACC-1001"},
 large:{label:"Unexpected transfer",merchant:"Demo Transfer",channel:"Bank transfer",amount:9500,baseline:650,balanceBefore:12000,attempts:3,hour:23,newRecipient:true,newDevice:true,account:"ACC-1002"},
 behavior:{label:"Unusual activity",merchant:"Demo Online Shop",channel:"Online payment",amount:975,baseline:250,balanceBefore:3600,attempts:4,hour:3,newRecipient:true,newDevice:true,account:"ACC-1003"}
};
function scenario(input,id="PREVIEW"){
 if(!Object.hasOwn(presets,input.preset))throw new Error("Unknown scenario preset.");
 const base=presets[input.preset];
 const bounds={amount:[1,100000],baseline:[1,20000],balanceBefore:[1,200000],attempts:[1,20],hour:[0,23]};
 const result={...base};
 for(const [key,[min,max]] of Object.entries(bounds)){
  const value=input[key];
  if(typeof value!=="number"||!Number.isFinite(value)||value<min||value>max||(["attempts","hour"].includes(key)&&!Number.isInteger(value)))throw new Error("Invalid "+key+".");
  result[key]=value;
 }
 for(const key of ["newRecipient","newDevice"]){if(typeof input[key]!=="boolean")throw new Error("Invalid "+key+".");result[key]=input[key];}
 if(!["ACC-1001","ACC-1002","ACC-1003"].includes(input.account))throw new Error("Unknown synthetic account.");
 result.account=input.account;
 result.id=id;result.time="Scenario · "+String(result.hour).padStart(2,"0")+":00";result.scenario=true;
 return result;
}
function preview(input){return scoreTransaction(scenario(input));}
module.exports={presets,scenario,preview};
