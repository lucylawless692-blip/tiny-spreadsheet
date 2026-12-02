import F from'node:fs';var VA='#VALUE!',NA='#N/A',RF='#REF!',NU='#NUM!',DV='#DIV/0!',NE='#NAME?',CI='#CIRC!',isE=v=>typeof v=='string'&&v[0]=='#',fin=v=>isFinite(v)?v:NU,DU=Date.UTC(1899,11,30),NR=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
var tn=v=>typeof v=='number'?v:v===null?0:isE(v)?v:typeof v=='boolean'?+v:(v=NR.exec(v))?(v[2]?+v[1]/100:+v[1]):VA,
tt=v=>typeof v=='string'?v:v===null?'':isE(v)?v:typeof v=='boolean'?v?'TRUE':'FALSE':''+ +v.toPrecision(15),
tb=v=>typeof v=='boolean'?v:isE(v)?v:v===null?false:typeof v=='number'?v!=0:/^true$/i.test(v)?true:/^false$/i.test(v)?false:VA,
M=Math,rk=v=>typeof v=='number'?0:typeof v=='string'?1:2,
bf=(v,o)=>v===null?(typeof o=='number'?0:typeof o=='string'?'':false):v,
ord=(a,b)=>{a=bf(a,b);b=bf(b,a);var x=rk(a),y=rk(b);if(x!=y)return x<y?-1:1;if(x==1){a=a.toLowerCase();b=b.toLowerCase()}return a<b?-1:a>b?1:0},
RE=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y,
tk=s=>{s=s.trimEnd();var out=[];var p=0;while(p<s.length){RE.lastIndex=p;var m=RE.exec(s);p=RE.lastIndex;var g=0;while(m[++g]==undefined);out.push(g==1?[0,+m[1]]:g==2?[1,m[2].slice(1,-1).replaceAll('""','"')]:g==3?[2,m[3].replaceAll('$','')]:g==4?[4,m[4].toUpperCase()]:[3,m[5]])}return out},
cr=s=>[s.charCodeAt(0)-64,+s.slice(1)],
PR={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5},
parse=(s,C0,R0,E)=>{var ts=tk(s),i=0,op=v=>ts[i]&&ts[i][0]==3&&ts[i][1]==v;var prim=()=>{var t=ts[i++];if(t[0]<2)return['v',t[1]];if(t[0]==2){var ps=t[1].split(':'),A=cr(ps[0]);if(A[0]==C0&&A[1]==R0)E.c=1;if(!ps[1])return['r',A[0],A[1],A[0],A[1]];var B=cr(ps[1]),p=A[0]<B[0]?A[0]:B[0],q=A[1]<B[1]?A[1]:B[1],u=A[0]>B[0]?A[0]:B[0],w=A[1]>B[1]?A[1]:B[1];if(C0>=p&&C0<=u&&R0>=q&&R0<=w)E.c=1;return['g',p,q,u,w]}if(t[0]==4){if(op('(')){i++;var as=[];if(!op(')'))do as.push(expr(1));while(op(',')&&++i);i++;return['f',t[1],as]}return t[1]=='TRUE'||t[1]=='FALSE'?['v',t[1]=='TRUE']:['n',t[1]]}var e=expr(1);i++;return e},
un=()=>{var a=op('-')||op('+')?['u',ts[i++][1],un()]:prim();while(op('%')){i++;a=['p',a]}return a},
expr=m=>{var a=un();while(ts[i]&&ts[i][0]==3&&PR[ts[i][1]]>=m){var o=ts[i++][1];a=['b',o,a,expr(PR[o]+1)]}return a};return expr(1)},
wb=w=>{var C={},fs=[];for(var l of w.split('\n')){if(!l)continue;var t=l.indexOf('\t'),ref=l.slice(0,t),[c,r]=cr(ref),tx=l.slice(t+1),e=[c,r,ref,tx[0]=='='];if(e[3])e[5]=parse(tx.slice(1),c,r,e),fs.push(e);else e[4]=tx[0]=="'"?tx.slice(1):tx=='TRUE'?true:tx=='FALSE'?false:/^-?\d+(\.\d+)?$/.test(tx)?+tx:tx;C[r*32+c]=e}
var cv=(c,r)=>{var x=C[r*32+c];if(!x)return null;if(!x[3])return x[4];if(x.c)return CI;if(x[4]==undefined){if(x.b){x.c=1;return CI}x.b=1;var v=ev(x[5]);x.b=0;x[4]=x.c?CI:v==null?0:v}return x[4]},
dm=n=>n[0]=='g'||n[0]=='r'?n.slice(1):null,
co=q=>{var out=[];for(var r=q[1];r<=q[3];r++)for(var c=q[0];c<=q[2];c++)out.push(cv(c,r));return out},
scan=(as,f)=>{for(var a of as){var q=dm(a),vs=q?co(q):[ev(a)];for(var v of vs){var r=f(v,q);if(r!=undefined)return r}}},
look=(v,L,t)=>{var f=-1;for(var k=0;k<L.length;k++){var x=L[k];if(x==null||isE(x)||rk(x)!=rk(v))continue;var o=ord(x,v);if(t==0?o==0:t==1?o<=0:o>=0){if(t==0)return k;f=k}else if(t)break}return f},
fn=(N,as)=>{var m=as.length,G=k=>ev(as[k]),W=k=>{var v=tn(G(k));return isE(v)?v:M.trunc(v)},q,v;switch(N){
case'SUM':case'AVERAGE':case'MIN':case'MAX':var xs=[],bad=scan(as,(v,rf)=>{if(!rf)v=tn(v);if(isE(v))return v;if(typeof v=='number'||!rf)xs.push(v)});if(bad!=undefined)return bad;if(N=='MIN'||N=='MAX')return xs.length?xs.reduce((m,x)=>N=='MIN'?M.min(m,x):M.max(m,x)):0;var s=xs.reduce((a,x)=>a+x,0);return N=='SUM'?fin(s):xs.length?fin(s/xs.length):DV;
case'COUNT':var n=0;scan(as,(v,rf)=>{if(typeof v=='number'||(!rf&&(typeof v=='boolean'||(typeof v=='string'&&!isE(tn(v))))))n++});return n;
case'IF':if(m<2||m>3)return VA;var c=tb(G(0));if(isE(c))return c;return c?G(1):m==3?G(2):false;
case'VLOOKUP':if(m<3||m>4)return VA;v=G(0);if(isE(v))return v;if(v===null)return NA;q=dm(as[1]);if(!q)return VA;var col=W(2);if(isE(col))return col;var ap=m==4?tb(G(3)):true;if(isE(ap))return ap;if(col<1)return VA;if(col>q[2]-q[0]+1)return RF;var k=look(v,co([q[0],q[1],q[0],q[3]]),ap?1:0);return k<0?NA:cv(q[0]+col-1,q[1]+k);
case'INDEX':if(m<2||m>3)return VA;q=dm(as[0]);if(!q)return VA;var row=W(1);if(isE(row))return row;var col=1;if(m==3)col=W(2);else if(q[1]==q[3]&&q[2]>q[0])col=row,row=1;if(isE(col))return col;if(row<1||col<1)return VA;if(row>q[3]-q[1]+1||col>q[2]-q[0]+1)return RF;return cv(q[0]+col-1,q[1]+row-1);
case'MATCH':if(m<2||m>3)return VA;v=G(0);if(isE(v))return v;if(v===null)return NA;q=dm(as[1]);if(!q)return VA;var t=m==3?W(2):1;if(isE(t))return t;t=M.sign(t);if(q[1]!=q[3]&&q[0]!=q[2])return NA;var k=look(v,co(q),t);return k<0?NA:k+1;
case'CONCAT':var s='',bad=scan(as,v=>{var t=tt(v);if(isE(t))return t;s+=t});return bad!=undefined?bad:s;
case'LEFT':case'RIGHT':if(m<1||m>2)return VA;var t=tt(G(0));if(isE(t))return t;var n=m==2?W(1):1;if(isE(n))return n;if(n<0)return VA;return N=='LEFT'?t.slice(0,n):n==0?'':t.slice(-n);
case'LEN':if(m!=1)return VA;var t=tt(G(0));return isE(t)?t:t.length;
case'DATE':if(m!=3)return VA;var p=[W(0),W(1),W(2)];for(var x of p)if(isE(x))return x;if(p[0]<1900||p[0]>9999)return NU;var s=(Date.UTC(p[0],p[1]-1,1)-DU)/864e5+p[2]-1;return s<61||s>2958465?NU:s;
case'YEAR':case'MONTH':case'DAY':if(m!=1)return VA;var n=W(0);if(isE(n))return n;if(n<61||n>2958465)return NU;var d=new Date(DU+n*864e5);return N=='YEAR'?d.getUTCFullYear():N=='MONTH'?d.getUTCMonth()+1:d.getUTCDate();}return NE},
ev=n=>{switch(n[0]){
case'v':return n[1];case'r':return cv(n[1],n[2]);case'g':return VA;case'n':return NE;
case'u':var v=ev(n[2]);if(n[1]=='+')return v;v=tn(v);return isE(v)?v:-v;
case'p':var x=tn(ev(n[1]));return isE(x)?x:x/100;
case'f':return fn(n[1],n[2]);
case'b':var op=n[1],a=ev(n[2]),b=ev(n[3]);if(op=='&'){var s=tt(a),t=tt(b);if(isE(s))return s;return isE(t)?t:s+t}if('=<>' .includes(op[0])){if(isE(a))return a;if(isE(b))return b;var o=ord(a,b);return op=='='?o==0:op=='<>'?o!=0:op=='<'?o<0:op=='>'?o>0:op=='<='?o<=0:o>=0}var x=tn(a),y=tn(b);if(isE(x))return x;if(isE(y))return y;if(op=='/')return y==0?DV:fin(x/y);if(op=='^'){var p=M.pow(x,y);return x==0&&y==0?NU:x==0&&y<0?DV:isNaN(p)?NU:fin(p)}return fin(op=='+'?x+y:op=='-'?x-y:x*y)}};
return fs.map(e=>{var v=cv(e[0],e[1]);return e[2]+'\t'+(isE(v)?v:typeof v=='boolean'?v?'TRUE':'FALSE':typeof v=='string'?JSON.stringify(v):v==null?'0':''+v)+'\n'}).join('')};
for(var id of F.readdirSync('/input')){var o=wb(''+F.readFileSync('/input/'+id+'/workbook.txt'));F.mkdirSync('/output/'+id,{recursive:true});F.writeFileSync('/output/'+id+'/values.txt',o)}
