#include "Frames.h"
#include <fstream>
#include <cassert>
int main(int argc,char** argv){
 assert(argc==2);
 std::ifstream in(argv[1],std::ios::binary);
 char buf[16384];in.read(buf,sizeof buf);int n=int(in.gcount());
 std::vector<circuit::Item> rows;
 assert(circuit::read(buf,n,rows)&&rows.size()>12);
 assert(!circuit::read(buf,n-1,rows));
 assert(!circuit::read("ABCD",4,rows));
 assert(circuit::read("RC46",4,rows)&&rows.empty());
}
