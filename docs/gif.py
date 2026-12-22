from PIL import Image
frames=[]
for page in ('home','feed','detail','library'):
    frame=Image.open('docs/'+page+'.png').convert('RGB')
    frame.thumbnail((740,520))
    frames.append(frame)
frames[0].save('docs/demo.gif',save_all=True,append_images=frames[1:],duration=1500,loop=0)