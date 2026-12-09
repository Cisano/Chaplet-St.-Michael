package coroncina.divina.misericordia;

import android.graphics.Color;
import android.graphics.Paint;

import java.io.FileOutputStream;

class Grano
{
	Paint grano = new Paint();
	float CoordX;
	float CoordY;

Grano(float x, float y, int color)
	{	
		grano.setAntiAlias(true);
		grano.setColor(color);
		//grano.setShadowLayer(Coroncina.aloneGrano, 0, 0, Color.BLUE);
		CoordX=x;
		CoordY=y;
}
}//fine classe