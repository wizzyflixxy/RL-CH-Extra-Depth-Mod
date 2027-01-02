#pragma once
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>
namespace circuit {
struct Item { int x,y,w,h; unsigned color; std::string text; };
inline bool read(const char* p, int size,std::vector<Item>& frame){
 if(size<4||size>16384||std::memcmp(p,"RC46",4))return false;
 std::vector<Item> next;
 for(int pos=4;pos<size;){
  if(size-pos<14||next.size()>=128)return false;
  std::int16_t v[4]; std::uint32_t color; std::uint16_t length;
  std::memcpy(v,p+pos,8); std::memcpy(&color,p+pos+8,4);std::memcpy(&length,p+pos+12,2);
  pos+=14;
  if(length>400||pos+length>size||v[0]<-310||v[0]>2230||v[1]<0||v[1]>1080||v[2]<0||v[2]>1920||v[3]<0||v[3]>1080)return false;
  if(v[2]&&v[3])next.push_back({v[0],v[1],v[2],v[3],color,std::string(p+pos,length)});
  pos+=length;
 }
 frame.swap(next);return true;
}
}
