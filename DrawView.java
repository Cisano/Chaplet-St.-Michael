package coroncina.divina.misericordia;

import java.io.IOException;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;
import android.view.View;

public class DrawView extends View /*implements TextToSpeech.OnInitListener*/ {
	/*** aggiunte per il parlato da google ***/
	//static boolean TTS_assente=false;
	//static String codTTS_Online=null;
	/*** aggiunte per il parlato da google ***/
	
	Paint grano = new Paint();
	Paint filo = new Paint();
	Paint croce= new Paint();
	Paint medaglietta= new Paint();//vedere se si possono unire i 2 paint
	private int coordY_Crocifisso;//COORDINATA Y DEL CROCIFISSO scelta in base a dove finisce il filo dritto
	static int contatore=0;

	static boolean validante=false;
	boolean scalato=false; //verifica se gli sfondi sono stati già scalati

	BitmapScaler scaler;
	
	Bitmap bmp0;
	int fattRiduzione;
	//static Thread thread;
	//Parlato parla = new Parlato(Coroncina.context);
	CaricatoreMichele loaderM;

	private int[] immaginiSfondo = {
			R.drawable.michele_sfondo,
	};

public DrawView(Context context) {
	super(context);

	loaderM=new CaricatoreMichele();

	Coroncina.drawViewInit=true;

	filo.setAntiAlias(true);
	filo.setStyle(Paint.Style.STROKE);
	filo.setColor(Color.GRAY);
	filo.setStrokeWidth(3.00f/*1.80f*/);//spessore filo
	grano.setAntiAlias(true);
	croce.setColor(Color.WHITE);
	//croce.setShadowLayer(Coroncina.aloneGrano, 0, 0, Color.WHITE);
	medaglietta.setAntiAlias(true);
	medaglietta.setColor(Color.WHITE);
	
	fattRiduzione=Coroncina.larg_schermo;
	//this.setWillNotDraw(true);
}

@Override
public void onDraw(Canvas canvas)
{
	imposta_sfondo_coroncina(canvas, 0);
			disegna_filo_michele(canvas);
			/*rendo il grano corrente rosso e visualizzo la preghiera annessa*/
			if (Coroncina.start)
				loaderM.sgrana(contatore); //visualizza_preghiera(contatore); //loader.sgrana(contatore);
			disegno_coroncina_michele(canvas);
			disegna_medaglia_michele(canvas);

	if(validante) { invalidate(); validante=false; System.out.println("invalidato"); }
}

/*************************************/
/*imposto lo sfondo per la coroncina */
/*************************************/
	void imposta_sfondo_coroncina(Canvas canvas, int i)
	{
		if(!scalato)
		try {
			scaler = new BitmapScaler(getResources(), immaginiSfondo[i], (fattRiduzione));
			bmp0=scaler.getScaled();
			scalato=true;
		} catch (IOException e) {
			// TODO Auto-generated catch block
			e.printStackTrace();
		}
		canvas.drawBitmap(bmp0, 0, 0, null);
	}

/*disegna il filo della coroncina a san michele*/
	void disegna_filo_michele(Canvas canvas)
	{
		canvas.drawOval(new RectF
						((Coroncina.larg_schermo/2)-Coroncina.raggioX_coroncina,
								(Coroncina.centroY_coroncina)-Coroncina.raggioY_coroncina,
								(Coroncina.larg_schermo/2)+Coroncina.raggioX_coroncina,
								(Coroncina.centroY_coroncina)+Coroncina.raggioY_coroncina),
				filo);
		canvas.drawLine(loaderM.gr[0].CoordX, loaderM.gr[0].CoordY, loaderM.gr[0].CoordX, loaderM.gr[Coroncina.GR_MICHELE -1].CoordY+(Coroncina.raggioGrano*3), filo);
	}


/*disegno i grani della coroncina san michele*/
	void disegno_coroncina_michele(Canvas canvas)
	{
		canvas.drawCircle(loaderM.gr[0].CoordX, loaderM.gr[0].CoordY, ((float)(Coroncina.raggioGrano*1.6)), loaderM.gr[0].grano);
		for(int id=1;id<40;id++)
			canvas.drawCircle(loaderM.gr[id].CoordX, loaderM.gr[id].CoordY, Coroncina.raggioGrano, loaderM.gr[id].grano);
		if(contatore<41) canvas.drawText("Grano "+(contatore+1), (Coroncina.larg_schermo/2)-Coroncina.raggioX_coroncina,(Coroncina.centroY_coroncina)+Coroncina.raggioY_coroncina, medaglietta);
		else canvas.drawText("Grano "+contatore, (Coroncina.larg_schermo/2)-Coroncina.raggioX_coroncina,(Coroncina.centroY_coroncina)+Coroncina.raggioY_coroncina, medaglietta);
	}

/*disegno medaglietta san michele*/
void disegna_medaglia_michele(Canvas canvas)
{
	int i=Coroncina.GR_MICHELE -1;
	/*prima di Coroncina.GR_MICHELE c'era MaxCont il cui valore era 30*/
	canvas.drawOval(new RectF
					(loaderM.gr[i].CoordX-Coroncina.raggioGrano*3, loaderM.gr[i].CoordY+(Coroncina.raggioGrano*3),
							loaderM.gr[i].CoordX+(Coroncina.raggioGrano*3), loaderM.gr[i].CoordY+(Coroncina.raggioGrano*11)),
			medaglietta);
		/*disegno la medaglietta*/
	//canvas.drawBitmap(BitmapFactory.decodeResource(getResources(), R.drawable.medaglietta), gr[40].CoordX-SanMichele.raggioGrano*3, gr[40].coordY_Crocifisso+(SanMichele.raggioGrano*3), null);

		/*mappo sulla medaglietta una immagine*/
	Drawable texture=getResources().getDrawable(R.drawable.michele_medaglietta);
	texture.setBounds((int)loaderM.gr[i].CoordX-Coroncina.raggioGrano*3, (int)loaderM.gr[i].CoordY+(Coroncina.raggioGrano*3),
			(int)loaderM.gr[i].CoordX+(Coroncina.raggioGrano*3), (int)loaderM.gr[i].CoordY+(Coroncina.raggioGrano*11));
	texture.draw(canvas);
		/*mappo sulla medaglietta una immagine*/

}

}