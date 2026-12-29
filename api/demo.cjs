const records=[
 {id:"TX-02481",merchant:"Atlas Exchange",channel:"Wire transfer",amount:14850,baseline:900,newRecipient:true,newDevice:true,attempts:3,hour:2,balanceBefore:22000,time:"Today · 14:42"},
 {id:"TX-02480",merchant:"Northstar Digital",channel:"Online payment",amount:3290,baseline:250,newRecipient:true,newDevice:true,attempts:4,hour:14,balanceBefore:10500,time:"Today · 14:38"},
 {id:"TX-02479",merchant:"Meridian Market",channel:"Card payment",amount:124.5,baseline:150,newRecipient:false,newDevice:false,attempts:1,hour:14,balanceBefore:5400,time:"Today · 14:31"},
 {id:"TX-02478",merchant:"Sahara Logistics",channel:"Bank transfer",amount:7600,baseline:1400,newRecipient:true,newDevice:false,attempts:1,hour:23,balanceBefore:12500,time:"Today · 14:22"},
 {id:"TX-02477",merchant:"Juniper Studio",channel:"Card payment",amount:240,baseline:100,newRecipient:true,newDevice:false,attempts:1,hour:14,balanceBefore:3900,time:"Today · 14:16"},
 {id:"TX-02476",merchant:"Cobalt Services",channel:"Online payment",amount:1940,baseline:450,newRecipient:false,newDevice:true,attempts:5,hour:13,balanceBefore:7200,time:"Today · 14:03"},
 {id:"TX-02475",merchant:"Oak & Olive",channel:"Card payment",amount:76.9,baseline:90,newRecipient:false,newDevice:false,attempts:1,hour:13,balanceBefore:2800,time:"Today · 13:55"},
 {id:"TX-02474",merchant:"Nexus Retail",channel:"Bank transfer",amount:1100,baseline:400,newRecipient:true,newDevice:false,attempts:1,hour:13,balanceBefore:6200,time:"Today · 13:48"}
];
const accounts=["ACC-1001","ACC-1002","ACC-1001","ACC-1003","ACC-1002","ACC-1001","ACC-1003","ACC-1002"];records.forEach((r,i)=>r.account=accounts[i]);module.exports={records};

