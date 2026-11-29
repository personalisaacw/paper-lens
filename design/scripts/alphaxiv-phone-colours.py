# Samples the dominant colours of regions in the alphaXiv phone screenshots.
#   python3 design/scripts/alphaxiv-phone-colours.py
# Boxes are in the coordinates of the screenshots as shown in chat (1186 px wide portrait, 2576 px wide
# landscape) and are scaled to whatever size the image on disk is. The values in research/alphaxiv.md were
# read from the full-resolution originals (1320x2868, 3x); the repo copies are half-size and quantised to
# 256 colours, so expect differences of a few points.
import sys,os
from PIL import Image
from collections import Counter
DIR=os.path.join(os.path.dirname(__file__),'..','screenshots','refs','alphaxiv','phone')
def dom(f,box,n=3,scale=None):
    im=Image.open(os.path.join(DIR,f+'.png')).convert('RGB')
    sc=scale or (im.size[0]/1186 if im.size[0]<im.size[1] else im.size[0]/2576)
    b=tuple(int(v*sc) for v in box)
    c=Counter(im.crop(b).getdata())
    return ['#%02x%02x%02x %d%%'%(k+(round(100*v/sum(c.values())),)) for k,v in c.most_common(n)]
Q=[
('page bg dark','p-dark-01-paper-header',(700,440,1000,480)),
('page bg light','p-light-01-paper-header',(700,440,1000,480)),
('title text dark','p-dark-01-paper-header',(44,540,920,600)),
('title text light','p-light-01-paper-header',(44,540,920,600)),
('muted "Submitted" dark','p-dark-01-paper-header',(44,418,456,456)),
('muted "Submitted" light','p-light-01-paper-header',(44,418,456,456)),
('chip bg dark','p-dark-01-paper-header',(48,1080,80,1155)),
('chip bg light','p-light-01-paper-header',(48,1080,80,1155)),
('chip initials circle dark','p-dark-01-paper-header',(662,1095,680,1140)),
('chip initials circle light','p-light-01-paper-header',(662,1095,680,1140)),
('ABSTRACT label dark','p-dark-01-paper-header',(44,1495,240,1527)),
('ABSTRACT label light','p-light-01-paper-header',(44,1495,240,1527)),
('body text dark','p-dark-01-paper-header',(44,1580,1000,1625)),
('body text light','p-light-01-paper-header',(44,1580,1000,1625)),
('Show more accent dark','p-dark-01-paper-header',(44,1982,244,2018)),
('Show more accent light','p-light-01-paper-header',(44,1982,244,2018)),
('primary button dark','p-dark-01-paper-header',(100,2130,400,2150)),
('primary button light','p-light-01-paper-header',(100,2130,400,2150)),
('bottom nav bg dark','p-dark-01-paper-header',(700,2230,1000,2330)),
('bottom nav bg light','p-light-01-paper-header',(700,2230,1000,2330)),
('nav top border dark','p-dark-01-paper-header',(300,2201,700,2205)),
('nav top border light','p-light-01-paper-header',(300,2201,700,2205)),
('FAB assistant dark','p-dark-01-paper-header',(1060,2090,1080,2100)),
('FAB assistant light','p-light-01-paper-header',(1060,2090,1080,2100)),
('FAB outline btn bg dark','p-dark-01-paper-header',(1040,1760,1060,1780)),
('FAB outline btn bg light','p-light-01-paper-header',(1040,1760,1060,1780)),
('secondary pill btn dark','p-dark-02-actions-overview-empty',(60,330,110,400)),
('secondary pill btn light','p-light-02-actions-overview-progress',(60,365,110,430)),
('card border dark','p-dark-02-actions-overview-empty',(43,950,47,1150)),
('card border light','p-light-02-actions-overview-progress',(43,980,47,1180)),
('progress fill light','p-light-02-actions-overview-progress',(200,1047,500,1056)),
('progress track light','p-light-02-actions-overview-progress',(700,1047,1000,1056)),
('progress fill dark (land)','l-dark-02-abstract-actions-progress',(600,1030,1000,1040)),
('progress track dark (land)','l-dark-02-abstract-actions-progress',(1300,1030,2000,1040)),
('audio card bg dark','p-dark-03-audio-similar-discussion',(600,620,1100,740)),
('audio card bg light','p-light-03-audio-similar',(600,600,1100,720)),
('audio icon circle dark','p-dark-03-audio-similar-discussion',(110,410,125,425)),
('audio icon circle light','p-light-03-audio-similar',(110,390,125,405)),
('caption italic dark','p-dark-05-caption-section-heading',(120,460,1060,500)),
('citation [p3] dark','p-dark-05-caption-section-heading',(372,1282,430,1312)),
('section link icon dark','p-dark-05-caption-section-heading',(50,965,90,995)),
('rail bg dark (land)','l-dark-01-paper-header',(180,330,360,380)),
('rail bg light (land)','l-light-01-paper-header',(180,330,360,380)),
('rail border dark (land)','l-dark-01-paper-header',(368,500,373,900)),
('rail border light (land)','l-light-01-paper-header',(368,500,373,900)),
('segmented toggle bg dark','l-dark-01-paper-header',(1420,195,1440,270)),
('segmented toggle active dark','l-dark-01-paper-header',(1195,205,1215,260)),
('segmented toggle bg light','l-light-01-paper-header',(1420,165,1440,215)),
('segmented toggle active light','l-light-01-paper-header',(1195,165,1215,210)),
('active nav pill dark','p-dark-09-chat-home',(150,2240,170,2320)),
('sheet bg dark','p-dark-07-notes-sheet',(400,1100,800,1300)),
('sheet border dark','p-dark-07-notes-sheet',(23,1000,26,1300)),
('lightbox dim (land)','l-dark-07-figure-viewer',(500,320,640,600)),
('shelf card bg dark','p-dark-10-library',(200,1200,450,1300)),
('shelf icon tile dark','p-dark-10-library',(80,1060,95,1075)),
]
for name,f,box in Q: print(f'{name:32s}',dom(f,box))
