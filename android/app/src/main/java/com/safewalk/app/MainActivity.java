package com.safewalk.app;

import com.getcapacitor.BridgeActivity;

import getcapacitor.community.contacts.ContactsPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(SosSmsPlugin.class);
        registerPlugin(PowerButtonSosPlugin.class);
        registerPlugin(ContactsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
