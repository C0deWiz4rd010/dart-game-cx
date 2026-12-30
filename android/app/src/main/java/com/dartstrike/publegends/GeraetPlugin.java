package com.dartstrike.publegends;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.view.WindowManager;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Was ein Browser kann, die Web-Ansicht einer App aber nicht. Gegenstück: src/native.ts. */
@CapacitorPlugin(name = "Geraet")
public class GeraetPlugin extends Plugin {

    /** Beim Zielen tippt man lange nichts an, der Bildschirm soll trotzdem an bleiben. */
    @PluginMethod
    public void wach(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("an", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    /** Öffnet das Teilen-Menü mit einer Datei, etwa dem Spielstand oder einer Zeitungsseite. */
    @PluginMethod
    public void teilen(PluginCall call) {
        String data = call.getString("daten");
        // Nur der Dateiname, nie ein Pfad.
        String name = new File(call.getString("name", "dart-strike.txt")).getName();
        if (data == null || name.isEmpty()) {
            call.reject("Es fehlt etwas zum Teilen.");
            return;
        }
        try {
            File folder = new File(getContext().getCacheDir(), "teilen");
            if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Kein Platz");
            File file = new File(folder, name);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(call.getString("typ", "text/plain"));
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri(name, uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, call.getString("titel", "Dart Strike")));
            call.resolve();
        } catch (IOException | IllegalArgumentException error) {
            call.reject("Teilen ging nicht.", error);
        }
    }
}
