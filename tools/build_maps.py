"""Cut the downloaded IGN sheets into the pieces the app loads, except the four plans that
build_history.py lines up. Usage: build_maps.py RAW_DIR [NAME...]   (RAW_DIR holds full_ov.png and raw/YEAR/r_c.jpg)"""
import sys,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'maps')
os.chdir(sys.argv[1])
W,H=4608,5120
def full(n):
    if n=='today':return Image.open('full_ov.png').convert('RGBA')
    im=Image.new('RGB',(W,H))
    for r in range(5):
        for c in range(4):im.paste(Image.open(f'raw/{n}/{r}_{c}.jpg'),(c*1152,r*1024))
    return im
def cut(n):
    im=full(n);d=os.path.join(OUT,n);os.makedirs(d,exist_ok=True)
    im.resize((1152,1280),Image.LANCZOS).save(d+'/all.webp',quality=70,method=4)
    for r in range(5):
        for c in range(4):im.crop((c*1152,r*1024,(c+1)*1152,(r+1)*1024)).save(f'{d}/{r}_{c}.webp',quality=66,method=4)
    return n
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:print(list(ex.map(cut,sys.argv[2:] or ['1956','1997','2006','2014','2023','today'])))
