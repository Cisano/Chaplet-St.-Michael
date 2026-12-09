package coroncina.divina.misericordia;

import android.content.res.Resources;
import android.support.v4.app.Fragment;
import android.app.Activity;
import android.os.Bundle;
import android.text.Layout;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;

public class Fragment_promesse extends Fragment{
	static int lay; //da Coroncina indico quale layout promesse caricare

public Fragment_promesse()
{
	/*faccio spegnere lo schermo*/
	((Activity) Coroncina.context).getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
}
	@Override
	public View onCreateView(LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) {

		View view = inflater.inflate(lay, container, false);

		return view;
	}
}