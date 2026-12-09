package coroncina.divina.misericordia;

import android.annotation.TargetApi;
import android.content.Context;
import android.os.Build;
import android.speech.tts.TextToSpeech;

import java.util.HashMap;

/**
 * Created by Doraemon on 03/02/2017.
 */

public class Parlato implements TextToSpeech.OnInitListener{

    static TextToSpeech myTTS;
    static boolean TTS_assente = false;

    Parlato(Context ctx)
    {
        myTTS = new TextToSpeech(ctx, this);
    }

    //setup TTS
    public void onInit(int initStatus) {
        //check for successful instantiation
        if (initStatus == TextToSpeech.SUCCESS)
            if(myTTS.getLanguage()==null) TTS_assente=true;
        //if(myTTS.getVoice().getLocale()==null) TTS_assente=true;
    }

    //speak the user text
    void speakWords(String speech) {
        //if(!TTS_assente) myTTS.speak(speech, TextToSpeech.QUEUE_FLUSH, null);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            ttsGreater21(speech);
        } else {
            ttsUnder20(speech);
        }
    }

    @SuppressWarnings("deprecation")
    private void ttsUnder20(String text) {
        HashMap<String, String> map = new HashMap<>();
        map.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, "MessageId");
        myTTS.speak(text, TextToSpeech.QUEUE_FLUSH, map);
    }

    @TargetApi(Build.VERSION_CODES.LOLLIPOP)
    private void ttsGreater21(String text) {
        String utteranceId=this.hashCode() + "";
        myTTS.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
    }

}