# The height of the ground for one bounding box: public terrain tiles (for London these hold the Environment Agency's LIDAR survey), saved as dem/<zoom>_<x>_<y>.png
import sys, math, os, urllib.request
W,S,E,N=map(float,sys.argv[1].split(',')); Z=15; n=2**Z; X=lambda lon:int((lon+180)/360*n); Y=lambda lat:int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n); os.makedirs('dem',exist_ok=True)
for x in range(X(W),X(E)+1):
    for y in range(Y(N),Y(S)+1): open(f'dem/{Z}_{x}_{y}.png','wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=60).read())
print(len(os.listdir('dem')),'tiles')
