#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <winsock2.h>
#include <windows.h>
#include <algorithm>
#include <cmath>
#include <filesystem>
#include <unordered_map>
#include <memory>
#include "Frames.h"
#include "bakkesmod/plugin/bakkesmodplugin.h"
#if __has_include("bakkesmod/wrappers/ImageWrapper.h")
#include "bakkesmod/wrappers/ImageWrapper.h"
#define ARENA_IMAGES
#endif
class CircuitArena: public BakkesMod::Plugin::BakkesModPlugin {
#ifdef ARENA_IMAGES
 std::unordered_map<std::string,std::shared_ptr<ImageWrapper>> pictures;
#endif
 SOCKET sock=INVALID_SOCKET;
 bool started=false;
 ULONGLONG received=0;
 std::vector<circuit::Item> frame;
 void draw(CanvasWrapper c);
 public:
 void onLoad() override;
 void onUnload() override;
};
BAKKESMOD_PLUGIN(CircuitArena,"Circuit Arena","04.6",PLUGINTYPE_FREEPLAY);
void CircuitArena::onLoad(){
 WSADATA data{};
 if(WSAStartup(MAKEWORD(2,2),&data))return;
 started=true;
 sock=socket(AF_INET,SOCK_DGRAM,IPPROTO_UDP);
 sockaddr_in local{};local.sin_family=AF_INET;local.sin_addr.s_addr=htonl(INADDR_LOOPBACK);local.sin_port=htons(49146);
 u_long nonblock=1;
 if(sock==INVALID_SOCKET||ioctlsocket(sock,FIONBIO,&nonblock)||::bind(sock,reinterpret_cast<sockaddr*>(&local),sizeof(local))){
  cvarManager->log("Circuit Arena could not open local port 49146");return;
 }
#ifdef ARENA_IMAGES
 try{
  auto dir=gameWrapper->GetDataFolder() / "CircuitArena";
  if(std::filesystem::is_directory(dir))for(auto& file:std::filesystem::directory_iterator(dir)){
   if(pictures.size()>=64)break;
   if(!file.is_regular_file()||file.path().extension()!=".png"||file.file_size()>4194304)continue;
   auto key=file.path().stem().string();
   for(auto& ch:key)if(ch>='a'&&ch<='z')ch-=32;
   pictures[key]=std::make_shared<ImageWrapper>(file.path(),true,false);
  }
 }catch(...){cvarManager->log("Could not read optional CircuitArena pictures");}
#endif
 gameWrapper->RegisterDrawable([this](CanvasWrapper c){draw(c);});
 cvarManager->log("Circuit Arena 04.6 ready");
}
void CircuitArena::onUnload(){
 if(sock!=INVALID_SOCKET)closesocket(sock);
 if(started)WSACleanup();
}
template<typename T> static void label(T& c,std::string str,float x,float y,float w,float h){
 float tw=std::max(1.f,float(str.size())*9.f),th=18.f;
 if constexpr(requires { c.GetStringSize(str,1.f,1.f); }){
  auto size=c.GetStringSize(str,1.f,1.f);
  if(size.X>0&&size.Y>0){tw=float(size.X);th=float(size.Y);}
 }
 float sy=h/th,sx=std::min(w/tw,sy);
 c.SetPosition(Vector2{int(x+(w-tw*sx)*.5f),int(y)});
 c.DrawString(str,sx,sy,false);
}
void CircuitArena::draw(CanvasWrapper c){
 char buffer[16384];
 for(int i=0;i<32;++i){
  int n=recv(sock,buffer,sizeof(buffer),0);
  if(n<=0)break;
  if(circuit::read(buffer,n,frame))received=GetTickCount64();
 }
 if(frame.empty()||GetTickCount64()-received>350||!gameWrapper->IsInGame()||gameWrapper->IsInOnlineGame())return;
 auto size=c.GetSize();
 float k=std::min(size.X/1920.f,size.Y/1080.f);
 if(k<=0)return;
 for(const auto& item:frame){
  LinearColor color{};
  color.R=float((item.color>>16)&255);color.G=float((item.color>>8)&255);
  color.B=float(item.color&255);color.A=float(item.color>>24);
  c.SetColor(color);
  float x=size.X*.5f+(item.x-960)*k,y=item.y*k;
  if(item.text.empty()){
   c.SetPosition(Vector2{int(std::round(x)),int(std::round(y))});
   c.FillBox(Vector2{int(std::ceil(item.w*k)),int(std::ceil(item.h*k))});
  }else if(item.text.front()==1){
#ifdef ARENA_IMAGES
   auto pic=pictures.find(item.text.substr(1));
   if(pic==pictures.end()||!pic->second->IsLoadedForCanvas())continue;
   auto dims=pic->second->GetSize();
   if(dims.X<=0||dims.Y<=0)continue;
   float scale=k*std::min(float(item.w)/dims.X,float(item.h)/dims.Y);
   c.SetPosition(Vector2{int(x+(item.w*k-dims.X*scale)/2),int(y+(item.h*k-dims.Y*scale)/2)});
   c.DrawTexture(pic->second.get(),scale);
#endif
  }else label(c,item.text,x,y,item.w*k,item.h*k);
 }
}
