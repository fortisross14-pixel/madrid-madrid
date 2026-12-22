import cv2,numpy as np
def fit(P):
    c=np.median(P,0);
    for _ in range(3):
        d=P-c;w=1/(1+np.abs(d@np.array(fit.n))**2) if fit.n is not None else np.ones(len(P))
        c=(P*w[:,None]).sum(0)/w.sum();d=P-c;C=(d*w[:,None]).T@d;val,vec=np.linalg.eigh(C);u=vec[:,1];fit.n=(-u[1],u[0])
    return c,u
fit.n=None
def straighten(c,eps,short):
    """contour -> polygon with few straight sides and sharp corners"""
    c=c[:,0].astype(np.float32);n=len(c)
    k=cv2.approxPolyDP(c.reshape(-1,1,2),eps,True)[:,0]
    if len(k)<4:return k
    idx=sorted({int(np.argmin(((c-q)**2).sum(1))) for q in k})
    # drop very short sides: the two long neighbours then meet in a sharp corner
    ed=[(a,b if b>a else b+n) for a,b in zip(idx,idx[1:]+idx[:1])]
    L=[np.linalg.norm(c[a%n]-c[b%n]) for a,b in ed]
    keep=[e for e,l in zip(ed,L) if l>=short]
    if len(keep)<3:return k
    lines=[]
    for a,b in keep:
        m=max(2,int((b-a)*.12));P=c[[i%n for i in range(a+m,b-m+1)]] if b-a>3*m+3 else c[[a%n,b%n]]
        fit.n=None;q,u=fit(P);d=c[b%n]-c[a%n];u=u if u@d>0 else -u;lines.append([q,u,np.linalg.norm(d)])
    # nearly parallel neighbours that are nearly the same line become one side
    ch=True
    while ch and len(lines)>3:
        ch=False
        for i in range(len(lines)):
            A,B=lines[i],lines[(i+1)%len(lines)]
            if A[1]@B[1]>.985:
                off=abs((B[0]-A[0])@np.array([-A[1][1],A[1][0]]))
                if off<eps*1.1:
                    w=A[2]+B[2];u=A[1]*A[2]+B[1]*B[2];u/=np.linalg.norm(u);lines[i]=[(A[0]*A[2]+B[0]*B[2])/w,u,w];del lines[(i+1)%len(lines)];ch=True;break
    out=[]
    for i in range(len(lines)):
        A,B=lines[i-1],lines[i];M=np.array([A[1],-B[1]]).T;near=(A[0]+A[1]*A[2]/2+B[0]-B[1]*B[2]/2)/2
        if abs(np.linalg.det(M))>.2:
            t=np.linalg.solve(M,B[0]-A[0]);p=A[0]+A[1]*t[0]
            if np.linalg.norm(p-near)<4*short:out.append(p);continue
        out+= [A[0]+A[1]*A[2]/2,B[0]-B[1]*B[2]/2]
    r=np.array(out,np.float32);a0=cv2.contourArea(c);a1=cv2.contourArea(r)
    return r if a0 and .8<a1/a0<1.25 and cv2.isContourConvex(cv2.convexHull(r)) else k
