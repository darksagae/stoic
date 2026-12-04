from manim import *
import numpy as np

class CardiacConduction(Scene):
    def construct(self):
        self.camera.background_color = "#101827"
        title = Text("The electrical journey of a heartbeat", font_size=34).to_edge(UP)
        self.add(title)
        # Educational schematic, not a patient-specific anatomical model.
        chambers = VGroup(*[RoundedRectangle(width=1.65,height=1.15,corner_radius=.3,color=RED_B,fill_opacity=.16).move_to(p) for p in [LEFT*4+UP*.9,LEFT*2.15+UP*.9,LEFT*4+DOWN*.5,LEFT*2.15+DOWN*.5]])
        labels=VGroup(*[Text(t,font_size=19).move_to(c) for t,c in zip(["RA","LA","RV","LV"],chambers)])
        self.add(chambers,labels)
        sa=LEFT*4.55+UP*1.3
        av=LEFT*3.45+UP*.25
        his=LEFT*3.08+DOWN*.15
        apex=LEFT*3.08+DOWN*1.15
        paths=[VMobject().set_points_as_corners([sa,LEFT*3.5+UP*1.15,LEFT*2.2+UP*1.15]),VMobject().set_points_as_corners([sa,av]),VMobject().set_points_as_corners([av,his,apex]),VMobject().set_points_as_corners([apex,LEFT*4+DOWN*.75,LEFT*4.5+DOWN*.1]),VMobject().set_points_as_corners([apex,LEFT*2.2+DOWN*.75,LEFT*1.7+DOWN*.1])]
        for p in paths: p.set_stroke(YELLOW,4,opacity=.25)
        self.add(*paths,Dot(sa,color=YELLOW),Dot(av,color=ORANGE))
        self.add(Text("SA",font_size=17).next_to(sa,UP),Text("AV",font_size=17).next_to(av,RIGHT))
        axes=Axes(x_range=[0,1,0.2],y_range=[-.4,1.2,.4],x_length=5,y_length=2.5,tips=False).shift(RIGHT*3)
        def ecg(t):
            return sum(a*np.exp(-((t-m)/w)**2) for a,m,w in [(.15,.17,.045),(-.15,.37,.018),(1,.40,.018),(-.25,.44,.022),(.3,.72,.08)])
        trace=axes.plot(ecg,x_range=[0,1],color=GREEN)
        self.add(axes,Text("Illustrative ECG",font_size=23).next_to(axes,UP))
        caption=Text("Normal sinus rhythm",font_size=25).to_edge(DOWN)
        self.add(caption)
        stages=[("SA node fires; atria depolarize (P wave)",[0,1],0,.28,10.64),("AV delay, then His-Purkinje activation (QRS)",[2,3,4],.28,.52,13.12),("Ventricular repolarization (T wave)",[],.52,1,12.64)]
        for text,indices,a,b,duration in stages:
            new=Text(text,font_size=24).to_edge(DOWN)
            segment=axes.plot(ecg,x_range=[a,b],color=GREEN)
            animations=[Transform(caption,new),Create(segment)]
            animations += [p.animate.set_stroke(YELLOW,5,opacity=1) for i,p in enumerate(paths) if i in indices]
            self.play(*animations,run_time=duration*.65)
            self.wait(duration*.35)
        self.add(Text("Which node delays conduction?",font_size=22,color=YELLOW).shift(DOWN*2.5))
        self.wait(2)
